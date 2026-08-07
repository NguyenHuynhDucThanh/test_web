import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import pool, { testConnection } from './db';

dotenv.config();

const app = express();
const httpServer = createServer(app);

// Allow CORS from Frontend
app.use(cors({
  origin: '*', // For demo ease
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true
}));

app.use(express.json({ limit: '15mb' }));

// Socket.io Setup
const io = new Server(httpServer, {
  cors: {
    origin: '*',
    methods: ['GET', 'POST']
  }
});

io.on('connection', (socket) => {
  console.log(`🔌 Client connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`🔌 Client disconnected: ${socket.id}`);
  });
});

// Middleware to check database connectivity
const checkDbConnection = async (req: express.Request, res: express.Response, next: express.NextFunction) => {
  try {
    const conn = await pool.getConnection();
    conn.release();
    next();
  } catch (error) {
    res.status(500).json({
      error: 'Database connection failed',
      details: 'Không thể kết nối đến cơ sở dữ liệu MySQL. Hãy chắc chắn rằng bạn đã khởi động MySQL và chạy file src/schema.sql để khởi tạo bảng occ_db.'
    });
  }
};

// -------------------------------------------------------------
// ROUTES / API ENDPOINTS
// -------------------------------------------------------------

// AUTH: LOGIN
app.post('/api/auth/login', checkDbConnection, async (req, res) => {
  const { username, password } = req.body;
  if (!username || !password) {
    return res.status(400).json({ error: 'Vui lòng nhập tài khoản và mật khẩu.' });
  }

  try {
    // Query by ID (Mã nhân viên)
    const [rows] = await pool.query('SELECT * FROM users WHERE id = ? AND password = ?', [username, password]);
    const usersList = rows as any[];
    
    if (usersList.length === 0) {
      return res.status(401).json({ error: 'Tài khoản hoặc mật khẩu không chính xác.' });
    }

    const user = usersList[0];
    res.json({
      id: user.id,
      username: user.id,
      name: user.name,
      role: user.role,
      departmentId: user.department_id,
      isFirstLogin: user.is_first_login === 1
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// AUTH: CHANGE PASSWORD (ON FIRST LOGIN)
app.post('/api/auth/change-password', checkDbConnection, async (req, res) => {
  const { userId, newPassword } = req.body;
  if (!userId || !newPassword) {
    return res.status(400).json({ error: 'Thiếu thông tin người dùng hoặc mật khẩu mới.' });
  }

  try {
    await pool.query('UPDATE users SET password = ?, is_first_login = 0 WHERE id = ?', [newPassword, userId]);
    res.json({ message: 'Đổi mật khẩu thành công.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// USERS LIST
app.get('/api/users', checkDbConnection, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, name, role, department_id FROM users');
    const users = (rows as any[]).map(u => ({
      id: u.id,
      username: u.id,
      name: u.name,
      role: u.role,
      departmentId: u.department_id
    }));
    res.json(users);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// CREATE NEW USER ACCOUNT (CEO or Manager)
app.post('/api/users', checkDbConnection, async (req, res) => {
  const { id, name, role, departmentId } = req.body;
  if (!id || !name || !role) {
    return res.status(400).json({ error: 'Vui lòng nhập đầy đủ thông tin: Mã nhân viên, Họ tên, Chức vụ.' });
  }

  // Validate ID format (no spaces or special characters, alphanumeric only)
  const idRegex = /^[a-zA-Z0-9_\-]+$/;
  if (!idRegex.test(id)) {
    return res.status(400).json({ error: 'Mã nhân viên (ID) không được chứa khoảng trắng hoặc ký tự đặc biệt.' });
  }

  try {
    // Check if user already exists
    const [existing] = await pool.query('SELECT id FROM users WHERE id = ?', [id]);
    if ((existing as any[]).length > 0) {
      return res.status(400).json({ error: `Mã nhân viên (ID) "${id}" đã tồn tại trên hệ thống.` });
    }

    // Insert user (password matches ID initially, is_first_login = 1)
    await pool.query(
      'INSERT INTO users (id, password, name, role, department_id, is_first_login) VALUES (?, ?, ?, ?, ?, 1)',
      [id, id, name, role, departmentId || null]
    );

    // Update department staff count if user belongs to a department
    if (departmentId) {
      await pool.query(
        'UPDATE departments SET staff_count = staff_count + 1 WHERE id = ?',
        [departmentId]
      );
    }

    // Broadcast update
    io.emit('user_added');

    res.status(201).json({ message: 'Tạo tài khoản thành công.' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DEPARTMENTS
app.get('/api/departments', checkDbConnection, async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT * FROM departments');
    // Map camelCase for Frontend
    const departments = (rows as any[]).map(d => ({
      id: d.id,
      name: d.name,
      manager: d.manager,
      staffCount: d.staff_count,
      targetSpeed: d.target_speed,
      actualSpeed: d.actual_speed,
      status: d.status,
      lackOfStaff: d.lack_of_staff === 1
    }));
    res.json(departments);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// Helper: Recalculate department speed and status dynamically based on current tasks in SQL
async function updateDepartmentStats(deptId: string) {
  try {
    // Get all tasks of this department
    const [tasksRows] = await pool.query('SELECT * FROM tasks WHERE department_id = ?', [deptId]);
    const tasks = tasksRows as any[];
    
    // Get department target speed and current staff status
    const [deptRows] = await pool.query('SELECT * FROM departments WHERE id = ?', [deptId]);
    const depts = deptRows as any[];
    if (depts.length === 0) return;
    const dept = depts[0];

    let actualSpeed = dept.actual_speed;
    let status = dept.status;

    if (tasks.length > 0) {
      let totalScore = 0;
      let hasBlocked = false;

      tasks.forEach(t => {
        if (t.status === 'completed') {
          totalScore += 100;
        } else if (t.status === 'blocked') {
          totalScore += 10;
          hasBlocked = true;
        } else {
          // todo or in-progress
          if (t.speed === 'fast') totalScore += 85;
          else if (t.speed === 'normal') totalScore += 70;
          else totalScore += 40; // slow
        }
      });

      actualSpeed = Math.round(totalScore / tasks.length);
      
      status = 'on-track';
      if (hasBlocked || actualSpeed < 55) {
        status = 'danger';
      } else if (actualSpeed < dept.target_speed || dept.lack_of_staff === 1) {
        status = 'warning';
      }
    } else {
      actualSpeed = 80; // default baseline
      status = dept.lack_of_staff === 1 ? 'warning' : 'on-track';
    }

    // Write back to DB
    await pool.query(
      'UPDATE departments SET actual_speed = ?, status = ? WHERE id = ?',
      [actualSpeed, status, deptId]
    );

    // Notify clients about department updates
    io.emit('departments_updated');
  } catch (err) {
    console.error('Failed to update department stats:', err);
  }
}

// TASKS (With Scoping)
app.get('/api/tasks', checkDbConnection, async (req, res) => {
  const { userId, userRole } = req.query;

  try {
    let query = `
      SELECT t.*, u.name AS assignee_name 
      FROM tasks t 
      LEFT JOIN users u ON t.assignee_id = u.id
    `;
    const params: any[] = [];

    if (userId && userRole) {
      if (userRole === 'employee') {
        query += ' WHERE t.assignee_id = ?';
        params.push(userId);
      } else if (userRole === 'manager') {
        // Find department of manager first
        const [userRows] = await pool.query('SELECT department_id FROM users WHERE id = ?', [userId]);
        const deptId = (userRows as any[])[0]?.department_id;
        query += ' WHERE t.department_id = ?';
        params.push(deptId || '');
      }
    }

    const [rows] = await pool.query(query, params);
    const tasks = (rows as any[]).map(t => ({
      id: t.id,
      title: t.title,
      assigneeId: t.assignee_id,
      assignee: t.assignee_name || 'Chưa phân công',
      departmentId: t.department_id,
      status: t.status,
      speed: t.speed,
      issueDescription: t.issue_description || undefined,
      lackOfStaff: t.lack_of_staff === 1
    }));
    res.json(tasks);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/tasks', checkDbConnection, async (req, res) => {
  const { id, title, assigneeId, departmentId, status, speed } = req.body;
  if (!id || !title || !assigneeId || !departmentId) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    await pool.query(
      'INSERT INTO tasks (id, title, assignee_id, department_id, status, speed, lack_of_staff) VALUES (?, ?, ?, ?, ?, ?, ?)',
      [id, title, assigneeId, departmentId, status || 'in-progress', speed || 'normal', 0]
    );

    await updateDepartmentStats(departmentId);
    
    // Broadcast change
    io.emit('task_added');
    
    res.status(201).json({ message: 'Task created successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.put('/api/tasks/:id', checkDbConnection, async (req, res) => {
  const { id } = req.params;
  const { status, speed, issueDescription, lackOfStaff, assigneeId } = req.body;

  try {
    // Find current task's department first
    const [taskRow] = await pool.query('SELECT department_id FROM tasks WHERE id = ?', [id]);
    const tasksFound = taskRow as any[];
    if (tasksFound.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const deptId = tasksFound[0].department_id;

    if (assigneeId) {
      await pool.query(
        'UPDATE tasks SET status = ?, speed = ?, issue_description = ?, lack_of_staff = ?, assignee_id = ? WHERE id = ?',
        [status, speed, issueDescription || null, lackOfStaff ? 1 : 0, assigneeId, id]
      );
    } else {
      await pool.query(
        'UPDATE tasks SET status = ?, speed = ?, issue_description = ?, lack_of_staff = ? WHERE id = ?',
        [status, speed, issueDescription || null, lackOfStaff ? 1 : 0, id]
      );
    }

    await updateDepartmentStats(deptId);

    // Broadcast change
    io.emit('task_updated');

    res.json({ message: 'Task updated successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.delete('/api/tasks/:id', checkDbConnection, async (req, res) => {
  const { id } = req.params;
  try {
    // Find department id first
    const [taskRow] = await pool.query('SELECT department_id FROM tasks WHERE id = ?', [id]);
    const tasksFound = taskRow as any[];
    if (tasksFound.length === 0) {
      return res.status(404).json({ error: 'Task not found' });
    }
    const deptId = tasksFound[0].department_id;

    await pool.query('DELETE FROM tasks WHERE id = ?', [id]);

    await updateDepartmentStats(deptId);

    // Broadcast change
    io.emit('task_deleted', { id });

    res.json({ message: 'Task deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// DAILY REPORTS (With Scoping)
app.get('/api/reports', checkDbConnection, async (req, res) => {
  const { userId, userRole } = req.query;

  try {
    let query = `
      SELECT r.*, u.name AS reporter_name 
      FROM daily_reports r 
      LEFT JOIN users u ON r.reporter_id = u.id
    `;
    const params: any[] = [];

    if (userId && userRole) {
      if (userRole === 'employee') {
        query += ' WHERE r.reporter_id = ?';
        params.push(userId);
      } else if (userRole === 'manager') {
        // Manager sees reports of their own department
        const [userRows] = await pool.query('SELECT department_id FROM users WHERE id = ?', [userId]);
        const deptId = (userRows as any[])[0]?.department_id;
        query += ' WHERE r.department_id = ?';
        params.push(deptId || '');
      }
    }
    
    query += ' ORDER BY r.date DESC, r.id DESC';

    const [rows] = await pool.query(query, params);
    const reports = (rows as any[]).map(r => ({
      id: r.id,
      date: r.date.toISOString().split('T')[0],
      reporterId: r.reporter_id,
      reporterName: r.reporter_name || 'N/A',
      departmentId: r.department_id,
      doneToday: r.done_today,
      plannedTomorrow: r.planned_tomorrow,
      blockers: r.blockers || '',
      resourceStatus: r.resource_status
    }));
    res.json(reports);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/reports', checkDbConnection, async (req, res) => {
  const { id, date, reporterId, departmentId, doneToday, plannedTomorrow, blockers, resourceStatus } = req.body;
  if (!id || !reporterId || !departmentId || !doneToday || !plannedTomorrow) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    await pool.query(
      'INSERT INTO daily_reports (id, date, reporter_id, department_id, done_today, planned_tomorrow, blockers, resource_status) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
      [id, date, reporterId, departmentId, doneToday, plannedTomorrow, blockers || null, resourceStatus || 'adequate']
    );

    // Automatically update department staff status
    const lackOfStaffVal = resourceStatus === 'lacking' ? 1 : 0;
    await pool.query(
      'UPDATE departments SET lack_of_staff = ? WHERE id = ?',
      [lackOfStaffVal, departmentId]
    );

    // Recalculate stats for that department
    await updateDepartmentStats(departmentId);

    // Broadcast
    io.emit('report_added');

    res.status(201).json({ message: 'Report submitted successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// CHAT MESSAGES
app.get('/api/messages', checkDbConnection, async (req, res) => {
  const { channel } = req.query;
  try {
    let rows;
    if (channel) {
      [rows] = await pool.query('SELECT * FROM chat_messages WHERE channel = ? ORDER BY created_at ASC', [channel]);
    } else {
      [rows] = await pool.query('SELECT * FROM chat_messages ORDER BY created_at ASC');
    }
    const messages = (rows as any[]).map(m => ({
      id: m.id,
      senderName: m.sender_name,
      senderRole: m.sender_role,
      content: m.content,
      timestamp: m.timestamp,
      channel: m.channel,
      fileName: m.file_name || undefined,
      fileType: m.file_type || undefined,
      fileData: m.file_data || undefined
    }));
    res.json(messages);
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/messages', checkDbConnection, async (req, res) => {
  const { id, senderName, senderRole, content, timestamp, channel, fileName, fileType, fileData } = req.body;
  if (!id || !senderName || !senderRole || !timestamp || !channel) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  try {
    await pool.query(
      'INSERT INTO chat_messages (id, sender_name, sender_role, content, timestamp, channel, file_name, file_type, file_data) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      [id, senderName, senderRole, content || '', timestamp, channel, fileName || null, fileType || null, fileData || null]
    );

    // Broadcast
    io.emit('message_added', { 
      id, 
      senderName, 
      senderRole, 
      content: content || '', 
      timestamp, 
      channel,
      fileName: fileName || undefined,
      fileType: fileType || undefined,
      fileData: fileData || undefined
    });

    res.status(201).json({ message: 'Message sent successfully' });
  } catch (error: any) {
    res.status(500).json({ error: error.message });
  }
});

// -------------------------------------------------------------
// START SERVER
// -------------------------------------------------------------
const PORT = process.env.PORT || 5000;

async function start() {
  await testConnection();
  
  httpServer.listen(PORT, () => {
    console.log(`🚀 OCC Backend Server đang chạy trên port: http://localhost:${PORT}`);
  });
}

start();
