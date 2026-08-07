import { useState, useMemo, useEffect, useRef } from 'react';
import {
  LayoutDashboard,
  Users,
  FileText,
  MessageSquare,
  AlertTriangle,
  TrendingUp,
  CheckCircle,
  Clock,
  Send,
  PlusCircle,
  AlertCircle,
  UserX,
  Trash2,
  LogOut,
  Briefcase
} from 'lucide-react';
import type { Department, Task, DailyReport, ChatMessage, User } from './types';
import {
  initialDepartments,
  initialTasks,
  initialDailyReports,
  initialChatMessages
} from './mockData';
import { api, socket } from './api';

// Offline static fallback user accounts
const mockUsers: User[] = [
  { id: 'CEO001', username: 'CEO001', name: 'Trần Việt Anh', role: 'ceo', isFirstLogin: true },
  { id: 'MGR001', username: 'MGR001', name: 'Nguyễn Văn Hùng', role: 'manager', departmentId: 'tech', isFirstLogin: true },
  { id: 'MGR002', username: 'MGR002', name: 'Trần Thị Mai', role: 'manager', departmentId: 'marketing', isFirstLogin: true },
  { id: 'MGR003', username: 'MGR003', name: 'Lê Hoàng Nam', role: 'manager', departmentId: 'sales', isFirstLogin: true },
  { id: 'MGR004', username: 'MGR004', name: 'Phạm Minh Châu', role: 'manager', departmentId: 'cs', isFirstLogin: true },
  { id: 'EMP101', username: 'EMP101', name: 'Đỗ Anh Tuấn', role: 'employee', departmentId: 'tech', isFirstLogin: true },
  { id: 'EMP102', username: 'EMP102', name: 'Hoàng Quốc Việt', role: 'employee', departmentId: 'tech', isFirstLogin: true },
  { id: 'EMP103', username: 'EMP103', name: 'Phạm Thanh Sơn', role: 'employee', departmentId: 'tech', isFirstLogin: true },
  { id: 'EMP201', username: 'EMP201', name: 'Nguyễn Hoài Nam', role: 'employee', departmentId: 'marketing', isFirstLogin: true },
  { id: 'EMP202', username: 'EMP202', name: 'Lê Thu Trang', role: 'employee', departmentId: 'marketing', isFirstLogin: true },
  { id: 'EMP301', username: 'EMP301', name: 'Nguyễn Tấn Đạt', role: 'employee', departmentId: 'sales', isFirstLogin: true },
  { id: 'EMP302', username: 'EMP302', name: 'Vũ Thị Hồng', role: 'employee', departmentId: 'sales', isFirstLogin: true },
  { id: 'EMP401', username: 'EMP401', name: 'Bùi Thị Hà', role: 'employee', departmentId: 'cs', isFirstLogin: true }
];

export default function App() {
  // Authentication states
  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    const saved = localStorage.getItem('occ_user');
    return saved ? JSON.parse(saved) : null;
  });

  const [showChangePassword, setShowChangePassword] = useState(() => {
    const saved = localStorage.getItem('occ_user');
    if (saved) {
      const user = JSON.parse(saved);
      return user.isFirstLogin === true;
    }
    return false;
  });
  const [newPasswordVal, setNewPasswordVal] = useState('');
  const [confirmPasswordVal, setConfirmPasswordVal] = useState('');
  const [changePasswordError, setChangePasswordError] = useState('');

  const [loginUsername, setLoginUsername] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginError, setLoginError] = useState('');

  // Data states
  const [departments, setDepartments] = useState<Department[]>(initialDepartments);
  const [tasks, setTasks] = useState<Task[]>(initialTasks);
  const [dailyReports, setDailyReports] = useState<DailyReport[]>(initialDailyReports);
  const [messages, setMessages] = useState<ChatMessage[]>(initialChatMessages);
  const [usersList, setUsersList] = useState<User[]>(mockUsers);
  const [isOfflineMode, setIsOfflineMode] = useState<boolean>(true);
  
  // Navigation states
  const [currentTab, setCurrentTab] = useState<'dashboard' | 'departments' | 'reports' | 'chat'>('dashboard');
  const [selectedChannel, setSelectedChannel] = useState<string>('global');

  // Filters for Department View
  const [deptFilter, setDeptFilter] = useState<string>('all');

  // Form States for adding tasks
  const [showAddTaskForm, setShowAddTaskForm] = useState<string | null>(null); // departmentId
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskAssigneeId, setNewTaskAssigneeId] = useState('');
  const [newTaskSpeed, setNewTaskSpeed] = useState<'fast' | 'normal' | 'slow'>('normal');

  // Form States for adding users
  const [showAddUserForm, setShowAddUserForm] = useState<string | null>(null); // departmentId
  const [newUserId, setNewUserId] = useState('');
  const [newUserName, setNewUserName] = useState('');
  const [newUserRole, setNewUserRole] = useState<'employee' | 'manager'>('employee');

  // Drawer states for Department details
  const [activeDeptDrawer, setActiveDeptDrawer] = useState<string | null>(null); // departmentId
  const [drawerTab, setDrawerTab] = useState<'tasks' | 'members'>('tasks');

  // Form States for Daily Reports
  const [reportForm, setReportForm] = useState({
    doneToday: '',
    plannedTomorrow: '',
    blockers: '',
    resourceStatus: 'adequate' as 'adequate' | 'lacking' | 'excess'
  });

  // Chat input
  const [chatInput, setChatInput] = useState('');
  const [selectedFile, setSelectedFile] = useState<{ name: string; type: string; data: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 10 * 1024 * 1024) {
      alert("Dung lượng tệp tin vượt quá 10MB. Vui lòng chọn tệp nhỏ hơn.");
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      setSelectedFile({
        name: file.name,
        type: file.type,
        data: reader.result as string
      });
    };
    reader.readAsDataURL(file);
  };

  // Filter States for Daily Reports
  const [reportDeptFilter, setReportDeptFilter] = useState('all');
  const [reportDateFilter, setReportDateFilter] = useState('');
  const [reportResourceFilter, setReportResourceFilter] = useState('all');
  const [reportBlockerFilter, setReportBlockerFilter] = useState('all');

  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (currentTab === 'chat') {
      setTimeout(scrollToBottom, 50);
    }
  }, [messages, selectedChannel, currentTab]);

  // -------------------------------------------------------------
  // DATA LOADING & SOCKET SYNC
  // -------------------------------------------------------------
  const loadAllData = async (userContext = currentUser) => {
    try {
      // If server is up, load DB users list
      const deptsPromise = api.getDepartments();
      const usersPromise = api.getUsers();
      const msgsPromise = api.getMessages();
      
      // Load scoped tasks and reports
      const tasksPromise = userContext 
        ? api.getTasks(userContext.id, userContext.role) 
        : api.getTasks();
      
      const reportsPromise = userContext
        ? api.getReports(userContext.id, userContext.role)
        : api.getReports();

      const [deptsData, usersData, tasksData, reportsData, msgsData] = await Promise.all([
        deptsPromise,
        usersPromise,
        tasksPromise,
        reportsPromise,
        msgsPromise
      ]);

      setDepartments(deptsData);
      setUsersList(usersData);
      setTasks(tasksData);
      setDailyReports(reportsData);
      setMessages(msgsData);
      setIsOfflineMode(false);
    } catch (error) {
      console.log('Backend offline, running in offline fallback mode:', error);
      setIsOfflineMode(true);
      
      // In offline mode, reset/keep mock values
      setUsersList(mockUsers);
    }
  };

  useEffect(() => {
    loadAllData();

    // Listeners for real-time synchronization
    const handleReload = () => {
      loadAllData();
    };

    socket.on('task_added', handleReload);
    socket.on('task_updated', handleReload);
    socket.on('task_deleted', handleReload);
    socket.on('report_added', handleReload);
    socket.on('message_added', handleReload);
    socket.on('departments_updated', handleReload);
    socket.on('user_added', handleReload);

    return () => {
      socket.off('task_added', handleReload);
      socket.off('task_updated', handleReload);
      socket.off('task_deleted', handleReload);
      socket.off('report_added', handleReload);
      socket.off('message_added', handleReload);
      socket.off('departments_updated', handleReload);
      socket.off('user_added', handleReload);
    };
  }, [currentUser]);

  // Adjust default tab based on role on mount / role change
  useEffect(() => {
    if (currentUser) {
      if (currentUser.role === 'employee') {
        setCurrentTab('dashboard'); // This will act as "My Tasks" screen
      } else {
        setCurrentTab('dashboard');
      }
    }
  }, [currentUser]);

  // -------------------------------------------------------------
  // AUTHENTICATION LOGIC
  // -------------------------------------------------------------
  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (isOfflineMode) {
      // Offline fallback auth check
      const matched = mockUsers.find(u => u.id === loginUsername);
      if (matched && loginPassword === loginUsername) {
        // First login: password matches ID
        setCurrentUser(matched);
        if (matched.isFirstLogin) {
          setShowChangePassword(true);
        } else {
          localStorage.setItem('occ_user', JSON.stringify(matched));
          loadAllData(matched);
        }
      } else if (matched && localStorage.getItem(`offline_pass_${loginUsername}`) === loginPassword) {
        // Normal login: password matches changed offline password
        const updatedOfflineUser = { ...matched, isFirstLogin: false };
        setCurrentUser(updatedOfflineUser);
        localStorage.setItem('occ_user', JSON.stringify(updatedOfflineUser));
        loadAllData(updatedOfflineUser);
      } else {
        setLoginError('Mã nhân viên (ID) hoặc mật khẩu không chính xác.');
      }
    } else {
      // Server authentication
      try {
        const userObj = await api.login(loginUsername, loginPassword);
        setCurrentUser(userObj);
        if (userObj.isFirstLogin) {
          setShowChangePassword(true);
        } else {
          localStorage.setItem('occ_user', JSON.stringify(userObj));
          loadAllData(userObj);
        }
      } catch (err: any) {
        setLoginError(err.message || 'Lỗi đăng nhập hệ thống.');
      }
    }
  };

  const handleChangePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setChangePasswordError('');

    if (!newPasswordVal.trim()) {
      setChangePasswordError('Vui lòng nhập mật khẩu mới.');
      return;
    }
    if (newPasswordVal !== confirmPasswordVal) {
      setChangePasswordError('Mật khẩu xác nhận không khớp.');
      return;
    }
    if (newPasswordVal === currentUser?.id) {
      setChangePasswordError('Mật khẩu mới không được trùng với mã nhân viên (ID).');
      return;
    }

    if (isOfflineMode && currentUser) {
      // Offline password update
      localStorage.setItem(`offline_pass_${currentUser.id}`, newPasswordVal);
      const updatedUser = { ...currentUser, isFirstLogin: false };
      setCurrentUser(updatedUser);
      localStorage.setItem('occ_user', JSON.stringify(updatedUser));
      setShowChangePassword(false);
      loadAllData(updatedUser);
      alert('Đổi mật khẩu thành công ở chế độ offline!');
    } else if (currentUser) {
      // Online password update via server
      try {
        await api.changePassword(currentUser.id, newPasswordVal);
        const updatedUser = { ...currentUser, isFirstLogin: false };
        setCurrentUser(updatedUser);
        localStorage.setItem('occ_user', JSON.stringify(updatedUser));
        setShowChangePassword(false);
        loadAllData(updatedUser);
        alert('Mật khẩu của bạn đã được cập nhật thành công!');
      } catch (err: any) {
        setChangePasswordError(err.message || 'Đổi mật khẩu thất bại.');
      }
    }
  };

  const handleLogout = () => {
    setCurrentUser(null);
    localStorage.removeItem('occ_user');
    setLoginUsername('');
    setLoginPassword('');
    // Clear scopes and trigger default states
    setTasks(initialTasks);
    setDailyReports(initialDailyReports);
    setMessages(initialChatMessages);
  };

  const handleCreateUserSubmit = async (deptId: string) => {
    if (!newUserId.trim() || !newUserName.trim()) {
      alert('Vui lòng nhập đầy đủ Mã nhân viên và Họ tên.');
      return;
    }

    const idRegex = /^[a-zA-Z0-9_\-]+$/;
    if (!idRegex.test(newUserId)) {
      alert('Mã nhân viên (ID) không được chứa khoảng trắng hoặc ký tự đặc biệt.');
      return;
    }

    if (isOfflineMode) {
      const exists = usersList.some(u => u.id === newUserId);
      if (exists) {
        alert(`Mã nhân viên "${newUserId}" đã tồn tại.`);
        return;
      }
      const newUserObj: User = {
        id: newUserId,
        username: newUserId,
        name: newUserName,
        role: newUserRole,
        departmentId: deptId,
        isFirstLogin: true
      };
      setUsersList(prev => [...prev, newUserObj]);
      
      setDepartments(prev => 
        prev.map(d => {
          if (d.id === deptId) {
            return { ...d, staffCount: d.staffCount + 1 };
          }
          return d;
        })
      );
      
      alert('Đã cấp tài khoản thành công ở chế độ offline.');
      setShowAddUserForm(null);
      setNewUserId('');
      setNewUserName('');
      setNewUserRole('employee');
    } else {
      try {
        await api.createUser({
          id: newUserId,
          name: newUserName,
          role: newUserRole,
          departmentId: deptId
        });
        alert('Cấp tài khoản mới thành công!');
        setShowAddUserForm(null);
        setNewUserId('');
        setNewUserName('');
        setNewUserRole('employee');
        loadAllData();
      } catch (err: any) {
        console.error('Failed to create user:', err);
        alert(err.message || 'Lỗi khi cấp tài khoản.');
      }
    }
  };

  // -------------------------------------------------------------
  // DYNAMIC STATS COMPUTATION (Scoping dependent)
  // -------------------------------------------------------------
  const processedDepartments = useMemo(() => {
    return departments.map(dept => {
      // Find tasks related to this department
      const deptTasks = tasks.filter(t => t.departmentId === dept.id);
      
      const recentReport = dailyReports
        .filter(r => r.departmentId === dept.id)
        .sort((a, b) => b.date.localeCompare(a.date))[0];
      
      const isLackingStaff = recentReport 
        ? recentReport.resourceStatus === 'lacking' 
        : dept.lackOfStaff;

      if (deptTasks.length === 0) {
        return { ...dept, lackOfStaff: isLackingStaff };
      }

      let totalScore = 0;
      let hasBlocked = false;

      deptTasks.forEach(t => {
        if (t.status === 'completed') {
          totalScore += 100;
        } else if (t.status === 'blocked') {
          totalScore += 10;
          hasBlocked = true;
        } else {
          if (t.speed === 'fast') totalScore += 85;
          else if (t.speed === 'normal') totalScore += 70;
          else totalScore += 40;
        }
      });

      const actualSpeed = Math.round(totalScore / deptTasks.length);
      
      let status: 'on-track' | 'warning' | 'danger' = 'on-track';
      if (hasBlocked || actualSpeed < 55) {
        status = 'danger';
      } else if (actualSpeed < dept.targetSpeed || isLackingStaff) {
        status = 'warning';
      }

      return {
        ...dept,
        actualSpeed,
        status,
        lackOfStaff: isLackingStaff
      };
    });
  }, [departments, tasks, dailyReports]);

  // General KPIs (Only full for CEO/Manager, limited view for Employee)
  const kpis = useMemo(() => {
    const totalTasks = tasks.length;
    const completedTasks = tasks.filter(t => t.status === 'completed').length;
    const completionRate = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const blockedTasksCount = tasks.filter(t => t.status === 'blocked').length;
    
    const avgSpeed = processedDepartments.length > 0
      ? Math.round(processedDepartments.reduce((acc, d) => acc + d.actualSpeed, 0) / processedDepartments.length)
      : 80;

    const staffShortages = processedDepartments.filter(d => d.lackOfStaff).length;

    return {
      totalTasks,
      completedTasks,
      completionRate,
      blockedTasksCount,
      avgSpeed,
      staffShortages
    };
  }, [tasks, processedDepartments]);

  const activeBottlenecks = useMemo(() => {
    const list: Array<{
      id: string;
      type: 'blocked' | 'shortage';
      title: string;
      description: string;
      deptName: string;
      severity: 'warning' | 'danger';
    }> = [];

    processedDepartments.forEach(d => {
      if (d.lackOfStaff) {
        list.push({
          id: `shortage-${d.id}`,
          type: 'shortage',
          title: `Thiếu nhân sự tại ${d.name}`,
          description: `Hiện tại bộ phận đang trong tình trạng thiếu nhân sự làm việc.`,
          deptName: d.name,
          severity: 'warning'
        });
      }
    });

    tasks.forEach(t => {
      if (t.status === 'blocked') {
        const dept = departments.find(d => d.id === t.departmentId);
        list.push({
          id: `blocked-${t.id}`,
          type: 'blocked',
          title: `Tắc nghẽn: ${t.title}`,
          description: t.issueDescription || 'Chưa cập nhật lý do cụ thể.',
          deptName: dept ? dept.name : 'N/A',
          severity: 'danger'
        });
      }
    });

    return list;
  }, [processedDepartments, tasks, departments]);

  // -------------------------------------------------------------
  // ACTIONS / MUTATIONS
  // -------------------------------------------------------------
  const handleAddTask = async (deptId: string) => {
    if (!newTaskTitle.trim() || !newTaskAssigneeId) {
      alert('Vui lòng điền tên công việc và chọn người phụ trách.');
      return;
    }
    
    const assigneeUser = usersList.find(u => u.id === newTaskAssigneeId);
    const dept = departments.find(d => d.id === deptId);

    const newTask: Task = {
      id: `task-${Date.now()}`,
      title: newTaskTitle,
      assigneeId: newTaskAssigneeId,
      assignee: assigneeUser ? assigneeUser.name : 'N/A',
      departmentId: deptId,
      status: 'in-progress',
      speed: newTaskSpeed
    };

    const systemMsg: ChatMessage = {
      id: `sys-${Date.now()}`,
      senderName: 'Hệ thống OCC',
      senderRole: 'Thông báo',
      content: `[Đầu việc mới] ${assigneeUser?.name} vừa được giao nhiệm vụ "${newTaskTitle}" tại bộ phận ${dept?.name}.`,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      channel: 'global'
    };

    if (isOfflineMode) {
      setTasks([...tasks, newTask]);
      setMessages(prev => [...prev, systemMsg]);
    } else {
      try {
        await api.createTask(newTask);
        await api.createMessage(systemMsg);
      } catch (err) {
        console.error('Failed to create task:', err);
        alert('Lỗi khi lưu đầu việc lên máy chủ backend.');
      }
    }
    
    // Reset forms
    setNewTaskTitle('');
    setNewTaskAssigneeId('');
    setNewTaskSpeed('normal');
    setShowAddTaskForm(null);
  };

  const handleUpdateTaskStatus = async (taskId: string, status: Task['status'], speed: Task['speed'], issueText?: string) => {
    const targetTask = tasks.find(t => t.id === taskId);
    if (!targetTask) return;

    const dept = departments.find(d => d.id === targetTask.departmentId);
    const blockerMsg: ChatMessage = {
      id: `sys-${Date.now()}`,
      senderName: 'Cảnh báo Điểm nghẽn',
      senderRole: 'Hệ thống',
      content: `🚨 [Tắc nghẽn] Công việc "${targetTask.title}" của ${targetTask.assignee || 'nhân viên'} (${dept?.name}) đang bị tắc nghẽn. Lý do: "${issueText}"`,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      channel: 'global'
    };

    if (isOfflineMode) {
      setTasks(prevTasks =>
        prevTasks.map(t => {
          if (t.id === taskId) {
            const updated = { ...t, status, speed, issueDescription: issueText };
            if (status !== 'blocked') {
              delete updated.issueDescription;
              delete updated.lackOfStaff;
            }
            return updated;
          }
          return t;
        })
      );
      if (status === 'blocked') {
        setMessages(prev => [...prev, blockerMsg]);
      }
    } else {
      try {
        await api.updateTask(taskId, { status, speed, issueDescription: issueText });
        if (status === 'blocked') {
          await api.createMessage(blockerMsg);
        }
      } catch (err) {
        console.error('Failed to update task status:', err);
        alert('Lỗi khi cập nhật trạng thái công việc.');
      }
    }
  };

  const handleDeleteTask = async (taskId: string) => {
    if (isOfflineMode) {
      setTasks(prev => prev.filter(t => t.id !== taskId));
    } else {
      try {
        await api.deleteTask(taskId);
      } catch (err) {
        console.error('Failed to delete task:', err);
        alert('Lỗi khi xóa công việc.');
      }
    }
  };

  const handleSubmitReport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUser) return;
    if (!reportForm.doneToday || !reportForm.plannedTomorrow) {
      alert('Vui lòng điền đầy đủ các thông tin bắt buộc.');
      return;
    }

    const deptId = currentUser.departmentId || 'tech';
    const newReportObj: DailyReport = {
      id: `report-${Date.now()}`,
      date: new Date().toISOString().split('T')[0],
      reporterId: currentUser.id,
      reporterName: currentUser.name,
      departmentId: deptId,
      doneToday: reportForm.doneToday,
      plannedTomorrow: reportForm.plannedTomorrow,
      blockers: reportForm.blockers || 'Bình thường, không có vấn đề gì.',
      resourceStatus: reportForm.resourceStatus
    };

    const dept = departments.find(d => d.id === deptId);
    const reportMsg: ChatMessage = {
      id: `sys-${Date.now()}`,
      senderName: currentUser.name,
      senderRole: `Báo cáo ${dept?.name || ''}`,
      content: `📝 Vừa gửi báo cáo hằng ngày:\n- Việc đã làm: ${reportForm.doneToday}\n- Kế hoạch: ${reportForm.plannedTomorrow}\n- Khó khăn: ${reportForm.blockers || 'Không'}\n- Nhân sự: ${reportForm.resourceStatus === 'lacking' ? '🔴 Thiếu nhân sự' : reportForm.resourceStatus === 'excess' ? '🟡 Dư thừa' : '🟢 Đầy đủ'}`,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      channel: deptId
    };
    const globalReportMsg = { ...reportMsg, id: `sys-g-${Date.now()}`, channel: 'global' };

    if (isOfflineMode) {
      setDailyReports([newReportObj, ...dailyReports]);
      setDepartments(prev => 
        prev.map(d => {
          if (d.id === deptId) {
            return { ...d, lackOfStaff: reportForm.resourceStatus === 'lacking' };
          }
          return d;
        })
      );
      setMessages(prev => [...prev, reportMsg, globalReportMsg]);
    } else {
      try {
        await api.createReport(newReportObj);
        await api.createMessage(reportMsg);
        await api.createMessage(globalReportMsg);
      } catch (err) {
        console.error('Failed to submit report:', err);
        alert('Lỗi khi gửi báo cáo ngày lên server.');
      }
    }

    setReportForm({
      doneToday: '',
      plannedTomorrow: '',
      blockers: '',
      resourceStatus: 'adequate'
    });

    alert('Đã cập nhật báo cáo ngày thành công và đồng bộ dữ liệu hệ thống.');
  };

  const handleSendMessage = async () => {
    if (!currentUser) return;
    if (!chatInput.trim() && !selectedFile) return;

    let roleName = 'CEO';
    if (currentUser.role === 'manager') roleName = 'Trưởng phòng';
    else if (currentUser.role === 'employee') roleName = 'Nhân viên';

    const newMsg: ChatMessage = {
      id: `chat-${Date.now()}`,
      senderName: currentUser.name,
      senderRole: roleName,
      content: chatInput,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
      channel: selectedChannel,
      fileName: selectedFile?.name,
      fileType: selectedFile?.type,
      fileData: selectedFile?.data
    };

    if (isOfflineMode) {
      setMessages([...messages, newMsg]);
    } else {
      try {
        await api.createMessage(newMsg);
      } catch (err) {
        console.error('Failed to send message:', err);
        alert('Lỗi khi gửi tin nhắn.');
      }
    }
    setChatInput('');
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Helper to export and download CSV files
  const downloadCSV = (filename: string, headers: string[], rows: string[][]) => {
    const BOM = '\uFEFF';
    let csvContent = BOM + headers.join(',') + '\n';
    
    rows.forEach(row => {
      const formattedRow = row.map(val => {
        let cleaned = val ? val.replace(/"/g, '""') : '';
        if (cleaned.includes(',') || cleaned.includes('\n') || cleaned.includes('"')) {
          cleaned = `"${cleaned}"`;
        }
        return cleaned;
      });
      csvContent += formattedRow.join(',') + '\n';
    });

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', filename);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportReports = () => {
    const headers = ['Ngày', 'Họ tên', 'Bộ phận', 'Việc đã làm', 'Kế hoạch ngày mai', 'Khó khăn/Nghẽn', 'Trạng thái nhân sự'];
    const rows = filteredDailyReports.map(r => {
      const dept = departments.find(d => d.id === r.departmentId);
      const resourceText = r.resourceStatus === 'lacking' ? 'Thiếu nhân sự' : r.resourceStatus === 'excess' ? 'Nhàn rỗi' : 'Đầy đủ';
      return [
        r.date,
        r.reporterName || '',
        dept ? dept.name : 'N/A',
        r.doneToday,
        r.plannedTomorrow,
        r.blockers,
        resourceText
      ];
    });
    downloadCSV(`baocao_occ_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  };

  const handleExportTasks = (deptId: string) => {
    const deptTasks = tasks.filter(t => t.departmentId === deptId);
    const headers = ['Mã việc', 'Tiêu đề công việc', 'Người phụ trách', 'Trạng thái', 'Vận tốc', 'Lý do bị nghẽn (nếu có)'];
    const rows = deptTasks.map(t => [
      t.id,
      t.title,
      t.assignee || 'Chưa phân công',
      t.status === 'todo' ? 'Chưa bắt đầu' : t.status === 'in-progress' ? 'Đang làm' : t.status === 'completed' ? 'Hoàn thành' : 'Bị nghẽn',
      t.speed === 'fast' ? 'Nhanh' : t.speed === 'normal' ? 'Bình thường' : 'Chậm',
      t.issueDescription || ''
    ]);
    downloadCSV(`congviec_${deptId}_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  };

  const handleExportChat = () => {
    const headers = ['Thời gian', 'Người gửi', 'Chức vụ', 'Nội dung tin nhắn', 'Tệp đính kèm'];
    const rows = currentChannelMessages.map(m => [
      m.timestamp,
      m.senderName,
      m.senderRole,
      m.content,
      m.fileName ? `${m.fileName} (${m.fileType})` : ''
    ]);
    downloadCSV(`lichsu_chat_${selectedChannel}_${new Date().toISOString().split('T')[0]}.csv`, headers, rows);
  };

  // -------------------------------------------------------------
  // RENDERING & SCOPED SUB-COMPONENTS
  // -------------------------------------------------------------

  // Filtered lists for departments tab & tasks list
  const filteredTasks = useMemo(() => {
    return tasks.filter(t => {
      const matchDept = deptFilter === 'all' || t.departmentId === deptFilter;
      return matchDept;
    });
  }, [tasks, deptFilter]);

  const currentChannelMessages = useMemo(() => {
    return messages.filter(m => m.channel === selectedChannel);
  }, [messages, selectedChannel]);

  const filteredDailyReports = useMemo(() => {
    return dailyReports.filter(r => {
      const matchDept = reportDeptFilter === 'all' || r.departmentId === reportDeptFilter;
      const matchDate = !reportDateFilter || r.date === reportDateFilter;
      
      let matchResource = true;
      if (reportResourceFilter === 'lacking') matchResource = r.resourceStatus === 'lacking';
      else if (reportResourceFilter === 'adequate') matchResource = r.resourceStatus === 'adequate';
      else if (reportResourceFilter === 'excess') matchResource = r.resourceStatus === 'excess';
      
      let matchBlocker = true;
      if (reportBlockerFilter === 'has_blockers') {
        matchBlocker = !!(r.blockers && r.blockers.trim() !== '' && r.blockers.toLowerCase() !== 'không' && !r.blockers.includes('bình thường') && !r.blockers.includes('không có'));
      } else if (reportBlockerFilter === 'no_blockers') {
        matchBlocker = !r.blockers || r.blockers.trim() === '' || r.blockers.toLowerCase() === 'không' || r.blockers.includes('bình thường') || r.blockers.includes('không có');
      }

      return matchDept && matchDate && matchResource && matchBlocker;
    });
  }, [dailyReports, reportDeptFilter, reportDateFilter, reportResourceFilter, reportBlockerFilter]);

  // Scoped employees for task assign dropdown
  const getDeptEmployees = (deptId: string) => {
    return usersList.filter(u => u.departmentId === deptId && u.role === 'employee');
  };

  // Render glassmorphic login screen if not authenticated
  if (!currentUser) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-color)', backgroundImage: 'radial-gradient(circle at center, rgba(99, 102, 241, 0.15) 0%, transparent 60%)' }}>
        <div className="glass-panel" style={{ width: '420px', padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
          <div style={{ textAlign: 'center' }}>
            <div className="logo-icon" style={{ margin: '0 auto 1rem', width: '50px', height: '50px' }}>
              <LayoutDashboard size={24} color="#fff" />
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 750, background: 'linear-gradient(to right, #fff, var(--text-secondary))', WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent' }}>Hệ thống Điều hành OCC</h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', marginTop: '0.25rem' }}>Đăng nhập bằng Mã nhân viên (ID) để tiếp tục</p>
          </div>

          {loginError && (
            <div className="glass-card" style={{ borderColor: 'var(--color-danger-border)', background: 'var(--color-danger-bg)', padding: '0.75rem', fontSize: '0.8rem', color: 'var(--color-danger)', textAlign: 'center' }}>
              {loginError}
            </div>
          )}

          <form onSubmit={handleLoginSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
            <div className="form-group">
              <label>Mã nhân viên (ID)</label>
              <input 
                type="text" 
                className="form-control" 
                placeholder="Ví dụ: CEO001, EMP101..." 
                value={loginUsername}
                onChange={e => setLoginUsername(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label>Mật khẩu</label>
              <input 
                type="password" 
                className="form-control" 
                placeholder="Mật khẩu (lần đầu bằng Mã ID)..." 
                value={loginPassword}
                onChange={e => setLoginPassword(e.target.value)}
                required
              />
            </div>
            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.85rem', marginTop: '0.5rem' }}>
              Đăng nhập hệ thống
            </button>
          </form>

          <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '1rem' }}>
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.5rem', fontWeight: 600 }}>TÀI KHOẢN MẪU (TÀI KHOẢN & MK TRÙNG NHAU):</span>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', fontSize: '0.7rem' }}>
              <div className="glass-card" style={{ padding: '0.4rem', cursor: 'pointer' }} onClick={() => { setLoginUsername('CEO001'); setLoginPassword('CEO001'); }}>
                👑 <strong>Sếp (CEO):</strong><br/>CEO001
              </div>
              <div className="glass-card" style={{ padding: '0.4rem', cursor: 'pointer' }} onClick={() => { setLoginUsername('MGR001'); setLoginPassword('MGR001'); }}>
                💼 <strong>Q.Lý Tech:</strong><br/>MGR001
              </div>
              <div className="glass-card" style={{ padding: '0.4rem', cursor: 'pointer' }} onClick={() => { setLoginUsername('EMP101'); setLoginPassword('EMP101'); }}>
                👤 <strong>N.Viên Tech:</strong><br/>EMP101
              </div>
              <div className="glass-card" style={{ padding: '0.4rem', cursor: 'pointer' }} onClick={() => { setLoginUsername('EMP401'); setLoginPassword('EMP401'); }}>
                👤 <strong>N.Viên CS:</strong><br/>EMP401
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Render glassmorphic force-change-password overlay if is first login
  if (showChangePassword) {
    return (
      <div style={{ display: 'flex', minHeight: '100vh', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-color)', backgroundImage: 'radial-gradient(circle at center, rgba(99, 102, 241, 0.15) 0%, transparent 60%)' }}>
        <div className="glass-panel" style={{ width: '420px', padding: '2.5rem', display: 'flex', flexDirection: 'column', gap: '1.5rem', boxShadow: '0 20px 40px rgba(0,0,0,0.5)' }}>
          <div style={{ textAlign: 'center' }}>
            <div className="logo-icon" style={{ margin: '0 auto 1rem', width: '50px', height: '50px', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'rgba(239, 68, 68, 0.15)', borderRadius: '50%', color: 'var(--color-danger)' }}>
              🔒
            </div>
            <h2 style={{ fontSize: '1.4rem', fontWeight: 750, color: '#fff' }}>Đổi Mật Khẩu Lần Đầu</h2>
            <p style={{ color: 'var(--color-warning)', fontSize: '0.85rem', marginTop: '0.5rem', fontWeight: 500 }}>
              Vì lý do bảo mật, bạn bắt buộc phải thay đổi mật khẩu mặc định trước khi sử dụng hệ thống.
            </p>
          </div>

          <form onSubmit={handleChangePasswordSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
            <div className="form-group">
              <label>Mã nhân viên (ID)</label>
              <input 
                type="text" 
                className="form-control" 
                value={currentUser?.id} 
                disabled 
                style={{ opacity: 0.6, cursor: 'not-allowed' }}
              />
            </div>

            <div className="form-group">
              <label>Mật khẩu mới</label>
              <input 
                type="password" 
                className="form-control" 
                placeholder="Nhập mật khẩu mới"
                value={newPasswordVal}
                onChange={e => setNewPasswordVal(e.target.value)}
                required
              />
            </div>

            <div className="form-group">
              <label>Xác nhận mật khẩu mới</label>
              <input 
                type="password" 
                className="form-control" 
                placeholder="Nhập lại mật khẩu mới"
                value={confirmPasswordVal}
                onChange={e => setConfirmPasswordVal(e.target.value)}
                required
              />
            </div>

            {changePasswordError && (
              <div className="glass-card" style={{ borderColor: 'var(--color-danger-border)', background: 'var(--color-danger-bg)', padding: '0.75rem', fontSize: '0.8rem', color: 'var(--color-danger)', textAlign: 'center' }}>
                {changePasswordError}
              </div>
            )}

            <button type="submit" className="btn btn-primary" style={{ width: '100%', padding: '0.85rem', fontWeight: 600 }}>
              Cập nhật mật khẩu
            </button>

            <button 
              type="button" 
              className="btn btn-secondary" 
              style={{ width: '100%', padding: '0.85rem' }} 
              onClick={handleLogout}
            >
              Hủy & Đăng xuất
            </button>
          </form>
        </div>
      </div>
    );
  }

  // Display role badge text
  const getRoleText = (role: string) => {
    if (role === 'ceo') return 'Tổng Giám đốc (CEO)';
    if (role === 'manager') return 'Trưởng phòng';
    return 'Nhân viên';
  };

  return (
    <div className="app-container">
      {/* SIDEBAR NAVIGATION */}
      <aside className="app-sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">
            <LayoutDashboard size={20} color="#fff" />
          </div>
          <span className="logo-text">OCC Dashboard</span>
        </div>

        <nav>
          <ul className="sidebar-menu">
            {currentUser.role !== 'employee' && (
              <li>
                <button 
                  onClick={() => setCurrentTab('dashboard')}
                  className={`menu-item ${currentTab === 'dashboard' ? 'active' : ''}`}
                >
                  <LayoutDashboard size={18} />
                  <span>Tổng quan</span>
                </button>
              </li>
            )}
            
            {currentUser.role === 'employee' && (
              <li>
                <button 
                  onClick={() => setCurrentTab('dashboard')}
                  className={`menu-item ${currentTab === 'dashboard' ? 'active' : ''}`}
                >
                  <Briefcase size={18} />
                  <span>Việc của tôi ({tasks.length})</span>
                </button>
              </li>
            )}

            <li>
              <button 
                onClick={() => setCurrentTab('departments')}
                className={`menu-item ${currentTab === 'departments' ? 'active' : ''}`}
              >
                <Users size={18} />
                <span>
                  {currentUser.role === 'ceo' 
                    ? `Phòng ban (${processedDepartments.length})` 
                    : currentUser.role === 'manager' 
                      ? 'Bộ phận của tôi' 
                      : 'Cơ cấu nhân sự'}
                </span>
              </button>
            </li>

            <li>
              <button 
                onClick={() => setCurrentTab('reports')}
                className={`menu-item ${currentTab === 'reports' ? 'active' : ''}`}
              >
                <FileText size={18} />
                <span>Báo cáo ngày</span>
              </button>
            </li>

            <li>
              <button 
                onClick={() => setCurrentTab('chat')}
                className={`menu-item ${currentTab === 'chat' ? 'active' : ''}`}
              >
                <MessageSquare size={18} />
                <span>Trao đổi nội bộ</span>
              </button>
            </li>
          </ul>
        </nav>

        <div className="sidebar-footer" style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'stretch' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <div className="avatar">{currentUser.name.substring(0, 2).toUpperCase()}</div>
            <div className="user-info">
              <span className="user-name" style={{ fontSize: '0.85rem' }}>{currentUser.name}</span>
              <span className="user-role" style={{ fontSize: '0.7rem' }}>{getRoleText(currentUser.role)}</span>
            </div>
          </div>
          <button 
            className="btn btn-secondary flex-align-center" 
            style={{ width: '100%', justifyContent: 'center', padding: '0.4rem', fontSize: '0.75rem', borderColor: 'rgba(239, 68, 68, 0.2)', color: 'var(--color-danger)' }}
            onClick={handleLogout}
          >
            <LogOut size={12} />
            Đăng xuất
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT AREA */}
      <main className="main-content">
        
        {/* CONNECTION ALERTS BANNER */}
        {isOfflineMode ? (
          <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', marginBottom: '1.5rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderColor: 'var(--color-warning)', background: 'var(--color-warning-bg)' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--color-warning)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <AlertCircle size={16} />
              Chế độ DEMO OFFLINE (Chưa chạy Backend server/MySQL). Thao tác sẽ lưu tạm trên trình duyệt.
            </span>
            <button className="btn btn-secondary" style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', borderColor: 'var(--color-warning-border)', background: 'rgba(255,255,255,0.05)' }} onClick={() => loadAllData()}>
              Thử kết nối lại
            </button>
          </div>
        ) : (
          <div className="glass-panel" style={{ padding: '0.75rem 1.25rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', borderColor: 'var(--color-success)', background: 'var(--color-success-bg)' }}>
            <span style={{ fontSize: '0.85rem', color: 'var(--color-success)', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <CheckCircle size={16} />
              Đã kết nối cơ sở dữ liệu MySQL thành công (Đồng bộ thời gian thực hoạt động).
            </span>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* 1. DASHBOARD TAB */}
        {/* ------------------------------------------------------------- */}
        {currentTab === 'dashboard' && (
          <div>
            <header className="page-header">
              <div className="page-title">
                {currentUser.role === 'employee' ? (
                  <>
                    <h1>Danh sách công việc của tôi</h1>
                    <p>Theo dõi và cập nhật tiến độ công việc được giao.</p>
                  </>
                ) : currentUser.role === 'manager' ? (
                  <>
                    <h1>Tổng quan Vận hành bộ phận</h1>
                    <p>Báo cáo hiệu suất, điểm nghẽn và tình trạng nhân sự phòng ban quản lý.</p>
                  </>
                ) : (
                  <>
                    <h1>Tổng quan Điều hành doanh nghiệp (CEO)</h1>
                    <p>Báo cáo hiệu suất phòng ban, điểm nghẽn toàn công ty và nhân sự theo thời gian thực.</p>
                  </>
                )}
              </div>
            </header>

            {/* If Employee: Render Personal Task List immediately on Dashboard */}
            {currentUser.role === 'employee' ? (
              <div className="glass-panel" style={{ padding: '1.5rem' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 650, marginBottom: '1rem', borderBottom: '1px solid var(--border-color)', paddingBottom: '0.5rem' }}>
                  Công việc của bạn ({tasks.length})
                </h3>
                
                {tasks.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '3rem 1rem', color: 'var(--text-muted)' }}>
                    <CheckCircle size={36} style={{ color: 'var(--color-success)', marginBottom: '0.75rem', opacity: 0.8 }} />
                    <p style={{ fontSize: '0.85rem' }}>Tuyệt vời! Bạn không có công việc nào đang dang dở hôm nay.</p>
                  </div>
                ) : (
                  <div className="task-list" style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1rem' }}>
                    {tasks.map(task => (
                      <div className="task-card" key={task.id} style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                        <div className="task-header">
                          <span className="task-title" style={{ fontSize: '0.95rem' }}>{task.title}</span>
                          <span className={`speed-tag ${task.speed}`}>{task.speed}</span>
                        </div>
                        
                        <div style={{ display: 'flex', gap: '1rem', margin: '0.5rem 0', fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          <span>Trạng thái: <strong>
                            {task.status === 'todo' ? 'Chưa bắt đầu' : task.status === 'in-progress' ? 'Đang thực hiện' : task.status === 'completed' ? 'Đã hoàn thành' : 'Đang bị tắc nghẽn'}
                          </strong></span>
                        </div>

                        {/* Employee controls: status, speed, blocker notes */}
                        <div style={{ display: 'flex', gap: '0.5rem', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '0.5rem', marginTop: '0.25rem' }}>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', flexGrow: 1 }}>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Cập nhật Trạng thái</span>
                            <select 
                              className="form-control" 
                              style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem' }} 
                              value={task.status} 
                              onChange={e => {
                                const nextStatus = e.target.value as Task['status'];
                                if (nextStatus === 'blocked') {
                                  const reason = prompt('Nhập lý do tắc nghẽn công việc:') || 'Chưa cập nhật lý do cụ thể.';
                                  handleUpdateTaskStatus(task.id, nextStatus, 'slow', reason);
                                } else {
                                  handleUpdateTaskStatus(task.id, nextStatus, task.speed);
                                }
                              }}
                            >
                              <option value="todo">Chưa thực hiện</option>
                              <option value="in-progress">Đang thực hiện</option>
                              <option value="completed">Hoàn thành</option>
                              <option value="blocked">Nghẽn (Blocked)</option>
                            </select>
                          </div>

                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', flexGrow: 1 }}>
                            <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Tốc độ xử lý</span>
                            <select 
                              className="form-control" 
                              style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem' }} 
                              value={task.speed} 
                              disabled={task.status === 'completed' || task.status === 'blocked'}
                              onChange={e => handleUpdateTaskStatus(task.id, task.status, e.target.value as Task['speed'], task.issueDescription)}
                            >
                              <option value="fast">Nhanh</option>
                              <option value="normal">Bình thường</option>
                              <option value="slow">Chậm</option>
                            </select>
                          </div>
                        </div>

                        {task.status === 'blocked' && (
                          <div className="task-issue" style={{ marginTop: '0.25rem' }}>
                            <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                              <AlertCircle size={10} /> Khó khăn:
                            </span>
                            <span>{task.issueDescription}</span>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              // CEO / Manager executive dashboard view
              <div>
                {/* KPI CARD STATS */}
                <section className="dashboard-grid">
                  <div className="glass-panel stat-card">
                    <div className="stat-info">
                      <h3>Công việc quản lý</h3>
                      <p>{kpis.totalTasks} <span style={{ fontSize: '0.8rem', fontWeight: 500, color: 'var(--text-secondary)' }}>đầu việc</span></p>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        Đã xong: {tasks.filter(t => t.status === 'completed').length} ({kpis.completionRate}%)
                      </span>
                    </div>
                    <div className="stat-icon" style={{ background: 'var(--color-primary-glow)', color: 'var(--color-primary)' }}>
                      <Briefcase size={20} />
                    </div>
                  </div>

                  <div className="glass-panel stat-card">
                    <div className="stat-info">
                      <h3>Điểm nghẽn (Blockers)</h3>
                      <p style={{ color: kpis.blockedTasksCount > 0 ? 'var(--color-danger)' : 'var(--text-primary)' }}>{kpis.blockedTasksCount}</p>
                      <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                        {kpis.blockedTasksCount > 0 ? 'Cần hỗ trợ xử lý ngay' : 'Không có công việc tắc nghẽn'}
                      </span>
                    </div>
                    <div className="stat-icon" style={{ 
                      background: kpis.blockedTasksCount > 0 ? 'var(--color-danger-bg)' : 'rgba(255, 255, 255, 0.05)', 
                      color: kpis.blockedTasksCount > 0 ? 'var(--color-danger)' : 'var(--text-muted)' 
                    }}>
                      <AlertTriangle size={20} />
                    </div>
                  </div>

                  {currentUser.role === 'ceo' && (
                    <>
                      <div className="glass-panel stat-card">
                        <div className="stat-info">
                          <h3>Tốc độ chung (Vận tốc)</h3>
                          <p>{kpis.avgSpeed}%</p>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            Chỉ tiêu trung bình: 85%
                          </span>
                        </div>
                        <div className="stat-icon" style={{ background: 'var(--color-success-bg)', color: 'var(--color-success)' }}>
                          <TrendingUp size={20} />
                        </div>
                      </div>

                      <div className="glass-panel stat-card">
                        <div className="stat-info">
                          <h3>Phòng ban thiếu người</h3>
                          <p style={{ color: kpis.staffShortages > 0 ? 'var(--color-warning)' : 'var(--text-primary)' }}>{kpis.staffShortages}</p>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                            {kpis.staffShortages > 0 ? 'Cần luân chuyển bổ sung' : 'Nhân sự đầy đủ'}
                          </span>
                        </div>
                        <div className="stat-icon" style={{ 
                          background: kpis.staffShortages > 0 ? 'var(--color-warning-bg)' : 'rgba(255, 255, 255, 0.05)', 
                          color: kpis.staffShortages > 0 ? 'var(--color-warning)' : 'var(--text-muted)' 
                        }}>
                          <Clock size={20} />
                        </div>
                      </div>
                    </>
                  )}
                  
                  {currentUser.role === 'manager' && (
                    <div className="glass-panel stat-card" style={{ gridColumn: 'span 2' }}>
                      <div className="stat-info">
                        <h3>Hiệu suất bộ phận ({departments.find(d => d.id === currentUser.departmentId)?.name})</h3>
                        <p style={{ fontSize: '1.5rem' }}>
                          Thực tế: <strong style={{ color: 'var(--color-primary-hover)' }}>
                            {processedDepartments.find(d => d.id === currentUser.departmentId)?.actualSpeed || 80}%
                          </strong> / Chỉ tiêu: {processedDepartments.find(d => d.id === currentUser.departmentId)?.targetSpeed || 85}%
                        </p>
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Trạng thái: {processedDepartments.find(d => d.id === currentUser.departmentId)?.status === 'on-track' ? '🟢 Tốt' : '🔴 Cảnh báo'}
                        </span>
                      </div>
                    </div>
                  )}
                </section>

                {/* VISUALS BLOCK */}
                <div className="dashboard-bottom-grid">
                  
                  {/* SVG speed charts (Only useful for CEO, or Manager to see how they perform compared to others) */}
                  <div className="glass-panel section-card">
                    <div className="section-title">
                      <h2>Tốc độ xử lý công việc (%)</h2>
                    </div>

                    <div className="chart-container">
                      {processedDepartments
                        .filter(dept => currentUser.role === 'ceo' || dept.id === currentUser.departmentId)
                        .map(dept => {
                          const isDanger = dept.actualSpeed < 55 || dept.status === 'danger';
                          const isWarning = dept.actualSpeed < dept.targetSpeed && dept.actualSpeed >= 55;
                          const barColor = isDanger 
                            ? 'var(--color-danger)' 
                            : isWarning 
                              ? 'var(--color-warning)' 
                              : 'var(--color-success)';

                          return (
                            <div className="chart-bar-wrapper" key={dept.id}>
                              <div className="chart-bar-container" style={{ width: currentUser.role === 'manager' ? '120px' : '45px' }}>
                                <div 
                                  style={{ 
                                    position: 'absolute', 
                                    bottom: `${dept.targetSpeed}%`, 
                                    left: 0, 
                                    right: 0, 
                                    height: '2px', 
                                    borderTop: '2px dashed rgba(255,255,255,0.25)',
                                    zIndex: 2
                                  }}
                                  title={`Chỉ tiêu: ${dept.targetSpeed}%`}
                                />
                                <div 
                                  className="chart-bar" 
                                  style={{ 
                                    height: `${dept.actualSpeed}%`, 
                                    background: `linear-gradient(to top, ${barColor} 50%, rgba(255,255,255,0.2))`
                                  }}
                                >
                                  <span className="chart-bar-val">{dept.actualSpeed}%</span>
                                </div>
                              </div>
                              <span className="chart-bar-label">{dept.name}</span>
                            </div>
                          );
                        })}
                    </div>
                  </div>

                  {/* Bottlenecks lists */}
                  <div className="glass-panel section-card">
                    <div className="section-title">
                      <h2>Khó khăn & Điểm nghẽn cần xử lý</h2>
                    </div>

                    <div className="bottleneck-list" style={{ overflowY: 'auto', maxHeight: '250px' }}>
                      {activeBottlenecks
                        .filter(b => {
                          if (currentUser.role === 'ceo') return true;
                          // Manager only sees bottlenecks in their department
                          const dept = departments.find(d => d.id === currentUser.departmentId);
                          return b.deptName === dept?.name;
                        })
                        .length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '2rem 1rem', color: 'var(--text-muted)' }}>
                          <CheckCircle size={32} style={{ color: 'var(--color-success)', marginBottom: '0.75rem', opacity: 0.7 }} />
                          <p style={{ fontSize: '0.85rem' }}>Bộ phận vận hành thông suốt, không có sự cố nào!</p>
                        </div>
                      ) : (
                        activeBottlenecks
                          .filter(b => {
                            if (currentUser.role === 'ceo') return true;
                            const dept = departments.find(d => d.id === currentUser.departmentId);
                            return b.deptName === dept?.name;
                          })
                          .map(b => (
                            <div key={b.id} className={`bottleneck-item ${b.severity}`}>
                              <div className="bottleneck-desc" style={{ width: '100%' }}>
                                <h4>{b.title}</h4>
                                <p>{b.description}</p>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.75rem' }}>
                                  <span style={{ color: 'var(--color-primary-hover)' }}>Bộ phận: {b.deptName}</span>
                                  <button 
                                    className="btn btn-secondary" 
                                    style={{ padding: '0.1rem 0.4rem', fontSize: '0.7rem', borderRadius: '4px' }}
                                    onClick={() => {
                                      const matchedDept = departments.find(d => d.name === b.deptName);
                                      if (matchedDept) {
                                        setSelectedChannel(matchedDept.id);
                                        setCurrentTab('chat');
                                      }
                                    }}
                                  >
                                    Chỉ đạo hỗ trợ
                                  </button>
                                </div>
                              </div>
                            </div>
                          ))
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* 2. DEPARTMENTS & EMPLOYEES TAB */}
        {/* ------------------------------------------------------------- */}
        {currentTab === 'departments' && (
          <div>
            <header className="page-header">
              <div className="page-title">
                <h1>Kiểm soát bộ phận & công việc phòng ban</h1>
                <p>Theo dõi chi tiết tiến độ, thành viên và giao việc.</p>
              </div>
            </header>

            {/* Scope visibility of departments tab */}
            {currentUser.role === 'employee' ? (
              <div className="glass-panel" style={{ padding: '2rem', textAlign: 'center' }}>
                <Users size={48} style={{ color: 'var(--color-primary)', marginBottom: '1rem', opacity: 0.7 }} />
                <h3 style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Thông tin Cơ cấu bộ phận</h3>
                <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: '500px', margin: '0 auto' }}>
                  Bạn đang thuộc bộ phận **{departments.find(d => d.id === currentUser.departmentId)?.name}**. Quản lý trực tiếp của bạn là **{departments.find(d => d.id === currentUser.departmentId)?.manager}**. Để giao việc hoặc thay đổi cấu trúc, vui lòng liên hệ Trưởng phòng hoặc Ban Giám Đốc.
                </p>
              </div>
            ) : (
              <div>
                {/* FILTERS PANEL */}
                {currentUser.role === 'ceo' && (
                  <div className="glass-panel" style={{ padding: '1rem 1.5rem', marginBottom: '1.5rem', display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                    <div className="flex-align-center" style={{ gap: '0.5rem' }}>
                      <span style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>Lọc Bộ phận:</span>
                      <select className="form-control" style={{ padding: '0.4rem 0.75rem', fontSize: '0.85rem' }} value={deptFilter} onChange={e => setDeptFilter(e.target.value)}>
                        <option value="all">Tất cả phòng ban</option>
                        {processedDepartments.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                {/* DEPARTMENTS CARD GRID */}
                <div className="dept-grid">
                  {processedDepartments
                    .filter(d => {
                      if (currentUser.role === 'ceo') {
                        return deptFilter === 'all' || d.id === deptFilter;
                      }
                      // Manager only sees their own department
                      return d.id === currentUser.departmentId;
                    })
                    .map(dept => {
                      const deptTasksList = filteredTasks.filter(t => t.departmentId === dept.id);
                      const completedTasksCount = deptTasksList.filter(t => t.status === 'completed').length;
                      const activeTasksCount = deptTasksList.length - completedTasksCount;

                      return (
                        <div className="glass-panel" key={dept.id} style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem', height: 'fit-content' }}>
                          
                          {/* Department Info Header */}
                          <div className="dept-header-info" style={{ marginBottom: '0.25rem' }}>
                            <div>
                              <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.25rem' }}>{dept.name}</h2>
                              <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>Quản lý: {dept.manager}</p>
                            </div>

                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '0.25rem' }}>
                              <span className={`status-badge ${dept.status}`} style={{ fontSize: '0.65rem' }}>
                                <span className={`pulsing-dot ${dept.status}`} />
                                {dept.status === 'on-track' ? 'Hoạt động Tốt' : dept.status === 'warning' ? 'Cần Lưu Ý' : 'Điểm Nghẽn Gấp'}
                              </span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>
                                Tốc độ: <strong>{dept.actualSpeed}%</strong> / {dept.targetSpeed}%
                              </span>
                            </div>
                          </div>

                          {/* Quick stats dashboard */}
                          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.5rem', background: 'rgba(255,255,255,0.02)', padding: '0.6rem 0.4rem', borderRadius: '6px', textAlign: 'center', fontSize: '0.75rem' }}>
                            <div>
                              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem', marginBottom: '0.15rem' }}>Thành viên</span>
                              <strong>{dept.staffCount} người</strong>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem', marginBottom: '0.15rem' }}>Đang chạy</span>
                              <strong style={{ color: activeTasksCount > 0 ? 'var(--color-warning)' : 'inherit' }}>{activeTasksCount} việc</strong>
                            </div>
                            <div>
                              <span style={{ color: 'var(--text-muted)', display: 'block', fontSize: '0.65rem', marginBottom: '0.15rem' }}>Hoàn thành</span>
                              <strong style={{ color: 'var(--color-success)' }}>{completedTasksCount} việc</strong>
                            </div>
                          </div>

                          {/* Visual Alert if department is in warning/danger */}
                          {dept.lackOfStaff && (
                            <div className="status-badge warning" style={{ display: 'flex', alignItems: 'center', gap: '0.25rem', padding: '0.25rem 0.5rem', fontSize: '0.7rem', width: 'fit-content' }}>
                              <UserX size={10} /> Thiếu hụt nhân sự bộ phận
                            </div>
                          )}

                          {/* Button to open Side Drawer */}
                          <button 
                            className="btn btn-primary" 
                            style={{ width: '100%', padding: '0.5rem', fontSize: '0.8rem', fontWeight: 600, marginTop: '0.5rem' }}
                            onClick={() => {
                              setActiveDeptDrawer(dept.id);
                              setDrawerTab('tasks');
                            }}
                          >
                            Xem chi tiết bộ phận
                          </button>
                        </div>
                      );
                    })}
                </div>

                {/* SIDE DRAWER COMPONENT */}
                {activeDeptDrawer && (() => {
                  const dept = processedDepartments.find(d => d.id === activeDeptDrawer);
                  if (!dept) return null;
                  const deptTasksList = filteredTasks.filter(t => t.departmentId === dept.id);
                  const deptEmployees = getDeptEmployees(dept.id);

                  return (
                    <div className="drawer-backdrop" onClick={() => setActiveDeptDrawer(null)}>
                      <div className="drawer-content" onClick={e => e.stopPropagation()}>
                        {/* Drawer Header */}
                        <div className="drawer-header">
                          <div>
                            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, color: 'white', margin: 0 }}>{dept.name}</h2>
                            <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', margin: '0.15rem 0 0' }}>Quản lý: {dept.manager}</p>
                          </div>
                          <button 
                            className="btn btn-secondary" 
                            style={{ padding: '0.25rem 0.5rem', fontSize: '0.75rem', borderRadius: '4px' }}
                            onClick={() => setActiveDeptDrawer(null)}
                          >
                            ✕ Đóng
                          </button>
                        </div>

                        {/* Drawer Tabs */}
                        <div className="drawer-tab-bar">
                          <button 
                            className={`drawer-tab-btn ${drawerTab === 'tasks' ? 'active' : ''}`}
                            onClick={() => setDrawerTab('tasks')}
                          >
                            📋 Công việc ({deptTasksList.length})
                          </button>
                          <button 
                            className={`drawer-tab-btn ${drawerTab === 'members' ? 'active' : ''}`}
                            onClick={() => setDrawerTab('members')}
                          >
                            👥 Nhân sự ({deptEmployees.length})
                          </button>
                        </div>

                        {/* Drawer Body */}
                        <div className="drawer-body">
                          {drawerTab === 'tasks' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                              
                              {/* Export Tasks Button */}
                              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                <button 
                                  className="btn btn-secondary flex-align-center" 
                                  style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem', borderRadius: '4px' }}
                                  onClick={() => handleExportTasks(dept.id)}
                                  title="Tải danh sách công việc phòng này dưới dạng CSV"
                                >
                                  📥 Xuất CSV danh sách việc
                                </button>
                              </div>

                              {/* Giao việc mới Form */}
                              {(currentUser.role === 'ceo' || (currentUser.role === 'manager' && currentUser.departmentId === dept.id)) && (
                                <div>
                                  {showAddTaskForm === dept.id ? (
                                    <div className="glass-card" style={{ background: 'rgba(255, 255, 255, 0.02)', border: '1px solid var(--color-primary-glow)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                      <h4 style={{ fontSize: '0.85rem', color: 'var(--color-primary-hover)', margin: 0 }}>Giao việc mới</h4>
                                      <div className="form-group" style={{ margin: 0 }}>
                                        <input 
                                          type="text" 
                                          placeholder="Tên công việc cần giao..." 
                                          className="form-control" 
                                          style={{ padding: '0.4rem 0.75rem', fontSize: '0.8rem' }}
                                          value={newTaskTitle}
                                          onChange={e => setNewTaskTitle(e.target.value)}
                                        />
                                      </div>
                                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                        <select 
                                          className="form-control" 
                                          style={{ padding: '0.4rem 0.5rem', fontSize: '0.8rem' }}
                                          value={newTaskAssigneeId}
                                          onChange={e => setNewTaskAssigneeId(e.target.value)}
                                        >
                                          <option value="">-- Chọn nhân viên --</option>
                                          <option value={dept.id === 'tech' ? 'MGR001' : dept.id === 'marketing' ? 'MGR002' : dept.id === 'sales' ? 'MGR003' : 'MGR004'}>
                                            Trưởng phòng (Quản lý)
                                          </option>
                                          {deptEmployees.map(emp => (
                                            <option key={emp.id} value={emp.id}>{emp.name}</option>
                                          ))}
                                        </select>
                                        <select 
                                          className="form-control"
                                          style={{ padding: '0.4rem 0.5rem', fontSize: '0.8rem' }}
                                          value={newTaskSpeed}
                                          onChange={e => setNewTaskSpeed(e.target.value as any)}
                                        >
                                          <option value="fast">Vận tốc: Nhanh</option>
                                          <option value="normal">Vận tốc: Thường</option>
                                          <option value="slow">Vận tốc: Chậm</option>
                                        </select>
                                      </div>
                                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                        <button className="btn btn-secondary" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} onClick={() => setShowAddTaskForm(null)}>Hủy</button>
                                        <button className="btn btn-primary" style={{ padding: '0.25rem 0.6rem', fontSize: '0.75rem' }} onClick={() => handleAddTask(dept.id)}>Giao việc</button>
                                      </div>
                                    </div>
                                  ) : (
                                    <button 
                                      className="btn btn-secondary flex-align-center" 
                                      style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem', padding: '0.5rem', borderStyle: 'dashed' }}
                                      onClick={() => {
                                        setShowAddTaskForm(dept.id);
                                        setNewTaskAssigneeId('');
                                      }}
                                    >
                                      <PlusCircle size={14} />
                                      Giao công việc mới cho bộ phận
                                    </button>
                                  )}
                                </div>
                              )}

                              {/* List of Tasks */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                {deptTasksList.length === 0 ? (
                                  <p style={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                                    Chưa có công việc nào được giao trong phòng ban này.
                                  </p>
                                ) : (
                                  deptTasksList.map(task => (
                                    <div className="task-card" key={task.id} style={{ background: 'rgba(255,255,255,0.02)' }}>
                                      <div className="task-header">
                                        <span className="task-title" style={{ fontSize: '0.85rem' }}>{task.title}</span>
                                        <button 
                                          className="btn" 
                                          style={{ background: 'transparent', color: 'var(--text-muted)', padding: 0 }}
                                          onClick={() => handleDeleteTask(task.id)}
                                          title="Xóa đầu việc"
                                        >
                                          <Trash2 size={12} />
                                        </button>
                                      </div>
                                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.5rem', marginTop: '0.25rem' }}>
                                        <span className="task-assignee" style={{ fontSize: '0.72rem' }}>Người phụ trách: <strong>{task.assignee}</strong></span>
                                        <span className={`speed-tag ${task.speed}`} style={{ fontSize: '0.65rem' }}>{task.speed}</span>
                                      </div>

                                      {/* Interactive controls */}
                                      <div style={{ display: 'flex', gap: '0.5rem', marginTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '0.5rem' }}>
                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', flexGrow: 1 }}>
                                          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Trạng thái</span>
                                          <select 
                                            className="form-control" 
                                            style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem' }} 
                                            value={task.status} 
                                            onChange={e => {
                                              const nextStatus = e.target.value as Task['status'];
                                              if (nextStatus === 'blocked') {
                                                const reason = prompt('Nhập lý do tắc nghẽn của công việc này:') || 'Chưa cập nhật lý do cụ thể.';
                                                handleUpdateTaskStatus(task.id, nextStatus, 'slow', reason);
                                              } else {
                                                handleUpdateTaskStatus(task.id, nextStatus, task.speed);
                                              }
                                            }}
                                          >
                                            <option value="todo">Chưa bắt đầu</option>
                                            <option value="in-progress">Đang làm</option>
                                            <option value="completed">Hoàn thành</option>
                                            <option value="blocked">Nghẽn (Blocked)</option>
                                          </select>
                                        </div>

                                        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.15rem', flexGrow: 1 }}>
                                          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>Vận tốc</span>
                                          <select 
                                            className="form-control" 
                                            style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem' }} 
                                            value={task.speed} 
                                            disabled={task.status === 'completed' || task.status === 'blocked'}
                                            onChange={e => handleUpdateTaskStatus(task.id, task.status, e.target.value as Task['speed'], task.issueDescription)}
                                          >
                                            <option value="fast">Nhanh</option>
                                            <option value="normal">Bình thường</option>
                                            <option value="slow">Chậm</option>
                                          </select>
                                        </div>
                                      </div>

                                      {task.status === 'blocked' && (
                                        <div className="task-issue" style={{ marginTop: '0.5rem', padding: '0.5rem', fontSize: '0.75rem' }}>
                                          <span style={{ fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                                            <AlertCircle size={10} /> Lý do bị nghẽn:
                                          </span>
                                          <span>{task.issueDescription}</span>
                                          <button 
                                            className="btn btn-primary" 
                                            style={{ padding: '0.15rem 0.4rem', fontSize: '0.65rem', marginTop: '0.25rem', width: 'fit-content' }}
                                            onClick={() => {
                                              setSelectedChannel(dept.id);
                                              setCurrentTab('chat');
                                              setActiveDeptDrawer(null);
                                            }}
                                          >
                                            Thảo luận hỗ trợ việc này
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          )}

                          {drawerTab === 'members' && (
                            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                              
                              {/* Cấp tài khoản inline Form */}
                              {(currentUser.role === 'ceo' || (currentUser.role === 'manager' && currentUser.departmentId === dept.id)) && (
                                <div>
                                  {showAddUserForm === dept.id ? (
                                    <div className="glass-card" style={{ background: 'rgba(255,255,255,0.02)', border: '1px solid rgba(245, 158, 11, 0.25)', padding: '1rem', display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
                                      <h4 style={{ fontSize: '0.8rem', color: 'var(--color-warning)', margin: 0 }}>Cấp tài khoản nhân sự mới</h4>
                                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem' }}>
                                        <input 
                                          type="text" 
                                          placeholder="Mã ID (Ví dụ: EMP104)" 
                                          className="form-control" 
                                          style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}
                                          value={newUserId}
                                          onChange={e => setNewUserId(e.target.value.toUpperCase())}
                                        />
                                        <input 
                                          type="text" 
                                          placeholder="Họ và tên nhân viên" 
                                          className="form-control" 
                                          style={{ padding: '0.35rem 0.5rem', fontSize: '0.75rem' }}
                                          value={newUserName}
                                          onChange={e => setNewUserName(e.target.value)}
                                        />
                                      </div>
                                      
                                      {currentUser.role === 'ceo' && (
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                          <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>Chức vụ:</span>
                                          <select 
                                            className="form-control" 
                                            style={{ padding: '0.2rem 0.4rem', fontSize: '0.75rem', width: 'auto' }}
                                            value={newUserRole}
                                            onChange={e => setNewUserRole(e.target.value as any)}
                                          >
                                            <option value="employee">Nhân viên (employee)</option>
                                            <option value="manager">Trưởng phòng (manager)</option>
                                          </select>
                                        </div>
                                      )}

                                      <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end' }}>
                                        <button className="btn btn-secondary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }} onClick={() => setShowAddUserForm(null)}>Hủy</button>
                                        <button className="btn btn-primary" style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }} onClick={() => handleCreateUserSubmit(dept.id)}>Cấp ID</button>
                                      </div>
                                    </div>
                                  ) : (
                                    <button 
                                      className="btn btn-secondary flex-align-center" 
                                      style={{ width: '100%', justifyContent: 'center', fontSize: '0.8rem', padding: '0.5rem', borderStyle: 'dashed' }}
                                      onClick={() => {
                                        setShowAddUserForm(dept.id);
                                        setNewUserId('');
                                        setNewUserName('');
                                        setNewUserRole('employee');
                                      }}
                                    >
                                      + Cấp thêm tài khoản nhân viên
                                    </button>
                                  )}
                                </div>
                              )}

                              {/* List of Members */}
                              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                                {deptEmployees.length === 0 ? (
                                  <p style={{ fontStyle: 'italic', fontSize: '0.8rem', color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                                    Chưa có tài khoản nhân viên nào trong phòng ban này.
                                  </p>
                                ) : (
                                  deptEmployees.map(emp => (
                                    <div 
                                      key={emp.id} 
                                      style={{ 
                                        display: 'flex', 
                                        justifyContent: 'space-between', 
                                        alignItems: 'center', 
                                        background: 'rgba(255,255,255,0.02)', 
                                        padding: '0.6rem 0.75rem', 
                                        borderRadius: '6px', 
                                        border: '1px solid rgba(255,255,255,0.03)' 
                                      }}
                                    >
                                      <span style={{ fontSize: '0.85rem', fontWeight: 500 }}>👤 {emp.name}</span>
                                      <span className="status-badge" style={{ background: 'rgba(255,255,255,0.05)', fontSize: '0.7rem' }}>
                                        ID: {emp.id}
                                      </span>
                                    </div>
                                  ))
                                )}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })()}

              </div>
            )}
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* 3. DAILY REPORTS TAB */}
        {/* ------------------------------------------------------------- */}
        {currentTab === 'reports' && (
          <div>
            <header className="page-header">
              <div className="page-title">
                <h1>Báo cáo ngày (Daily Journal)</h1>
                <p>Nơi gửi báo cáo công việc và tình hình tài nguyên nội bộ trực tiếp cho Quản lý & CEO.</p>
              </div>
            </header>

            <div className="log-layout">
              {/* Form Gửi báo cáo (Nhân viên & Trưởng phòng có thể gửi báo cáo, CEO chỉ xem) */}
              <div className="glass-panel" style={{ padding: '1.5rem', height: 'fit-content' }}>
                <h2 style={{ fontSize: '1.1rem', fontWeight: 650, marginBottom: '1.25rem', color: 'var(--color-primary-hover)' }}>
                  {currentUser.role === 'ceo' ? 'Bộ lọc Báo cáo' : 'Gửi báo cáo hôm nay'}
                </h2>
                
                {currentUser.role === 'ceo' ? (
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                    Tài khoản CEO có quyền giám sát toàn bộ báo cáo từ các phòng ban. Danh sách hiển thị chi tiết bên phải.
                  </p>
                ) : (
                  <form onSubmit={handleSubmitReport}>
                    <div className="form-group">
                      <label>Người báo cáo</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        value={currentUser.name} 
                        disabled
                      />
                    </div>

                    <div className="form-group">
                      <label>Bộ phận/Phòng ban</label>
                      <input 
                        type="text" 
                        className="form-control" 
                        value={departments.find(d => d.id === currentUser.departmentId)?.name || 'Ban điều hành'} 
                        disabled
                      />
                    </div>

                    <div className="form-group">
                      <label>Đã làm được hôm nay *</label>
                      <textarea 
                        className="form-control" 
                        placeholder="Ghi chi tiết những việc đã giải quyết xong..." 
                        value={reportForm.doneToday} 
                        onChange={e => setReportForm({ ...reportForm, doneToday: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Kế hoạch ngày mai *</label>
                      <textarea 
                        className="form-control" 
                        placeholder="Công việc dự kiến xử lý tiếp theo..." 
                        value={reportForm.plannedTomorrow} 
                        onChange={e => setReportForm({ ...reportForm, plannedTomorrow: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label>Điểm nghẽn / Khó khăn (nếu có)</label>
                      <textarea 
                        className="form-control" 
                        placeholder="Để trống nếu hoạt động bình thường..." 
                        value={reportForm.blockers} 
                        onChange={e => setReportForm({ ...reportForm, blockers: e.target.value })}
                      />
                    </div>

                    <div className="form-group">
                      <label>Trạng thái nhân lực bộ phận</label>
                      <div className="radio-group" style={{ marginTop: '0.25rem' }}>
                        <label className="radio-label">
                          <input 
                            type="radio" 
                            name="resource" 
                            checked={reportForm.resourceStatus === 'adequate'}
                            onChange={() => setReportForm({ ...reportForm, resourceStatus: 'adequate' })}
                          />
                          🟢 Đầy đủ
                        </label>
                        <label className="radio-label">
                          <input 
                            type="radio" 
                            name="resource" 
                            checked={reportForm.resourceStatus === 'lacking'}
                            onChange={() => setReportForm({ ...reportForm, resourceStatus: 'lacking' })}
                          />
                          🔴 Thiếu người
                        </label>
                        <label className="radio-label">
                          <input 
                            type="radio" 
                            name="resource" 
                            checked={reportForm.resourceStatus === 'excess'}
                            onChange={() => setReportForm({ ...reportForm, resourceStatus: 'excess' })}
                          />
                          🟡 Dư thừa
                        </label>
                      </div>
                    </div>

                    <button type="submit" className="btn btn-primary" style={{ width: '100%', marginTop: '0.5rem' }}>
                      Gửi báo cáo & Đồng bộ OCC
                    </button>
                  </form>
                )}
              </div>

              {/* Lịch sử báo cáo */}
              <div className="glass-panel" style={{ padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                <div className="flex-between" style={{ borderBottom: '1px solid rgba(255,255,255,0.05)', paddingBottom: '0.75rem', alignItems: 'center' }}>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 650, margin: 0 }}>
                    {currentUser.role === 'employee' ? 'Lịch sử báo cáo của tôi' : 'Danh sách báo cáo ngày'} ({filteredDailyReports.length})
                  </h2>
                  <button 
                    className="btn btn-secondary flex-align-center" 
                    style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem', borderRadius: '4px' }}
                    onClick={handleExportReports}
                    title="Tải báo cáo đã lọc về máy dưới dạng CSV"
                  >
                    📥 Xuất báo cáo (CSV)
                  </button>
                </div>

                {/* FILTER BAR BAR */}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', background: 'rgba(255,255,255,0.02)', padding: '1rem', borderRadius: '8px', border: '1px solid rgba(255,255,255,0.05)', fontSize: '0.8rem' }}>
                  {/* 1. Filter Department (CEO only) */}
                  {currentUser.role === 'ceo' && (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flexGrow: 1, minWidth: '130px' }}>
                      <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Bộ phận</span>
                      <select 
                        className="form-control" 
                        style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                        value={reportDeptFilter}
                        onChange={e => setReportDeptFilter(e.target.value)}
                      >
                        <option value="all">Tất cả bộ phận</option>
                        {processedDepartments.map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {/* 2. Filter Date */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flexGrow: 1, minWidth: '120px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Lọc theo ngày</span>
                    <div style={{ display: 'flex', gap: '0.25rem' }}>
                      <input 
                        type="date" 
                        className="form-control"
                        style={{ padding: '0.3rem 0.5rem', fontSize: '0.8rem', flexGrow: 1 }}
                        value={reportDateFilter}
                        onChange={e => setReportDateFilter(e.target.value)}
                      />
                      {reportDateFilter && (
                        <button 
                          className="btn btn-secondary" 
                          style={{ padding: '0.2rem 0.4rem', fontSize: '0.7rem' }}
                          onClick={() => setReportDateFilter('')}
                          title="Xóa lọc ngày"
                        >
                          ✕
                        </button>
                      )}
                    </div>
                  </div>

                  {/* 3. Filter Resource Status */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flexGrow: 1, minWidth: '120px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Trạng thái nhân sự</span>
                    <select 
                      className="form-control" 
                      style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                      value={reportResourceFilter}
                      onChange={e => setReportResourceFilter(e.target.value)}
                    >
                      <option value="all">Tất cả trạng thái</option>
                      <option value="adequate">🟢 Đủ nhân sự</option>
                      <option value="lacking">🔴 Thiếu nhân sự</option>
                      <option value="excess">🟡 Nhàn rỗi</option>
                    </select>
                  </div>

                  {/* 4. Filter Blockers */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', flexGrow: 1, minWidth: '120px' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}>Khó khăn / Điểm nghẽn</span>
                    <select 
                      className="form-control" 
                      style={{ padding: '0.35rem 0.6rem', fontSize: '0.8rem' }}
                      value={reportBlockerFilter}
                      onChange={e => setReportBlockerFilter(e.target.value)}
                    >
                      <option value="all">Tất cả báo cáo</option>
                      <option value="has_blockers">⚠️ Có khó khăn/nghẽn</option>
                      <option value="no_blockers">✅ Hoạt động bình thường</option>
                    </select>
                  </div>
                </div>

                <div className="logs-timeline" style={{ overflowY: 'auto', maxHeight: '550px', paddingRight: '0.5rem' }}>
                  {filteredDailyReports.length === 0 ? (
                    <p style={{ fontStyle: 'italic', fontSize: '0.85rem', color: 'var(--text-muted)', textAlign: 'center', padding: '2rem 0' }}>
                      Không tìm thấy báo cáo nào khớp với bộ lọc hiện tại.
                    </p>
                  ) : (
                    filteredDailyReports.map(report => {
                      const dept = departments.find(d => d.id === report.departmentId);
                      const isAlert = report.resourceStatus === 'lacking' || (report.blockers && report.blockers.trim() !== '' && report.blockers.toLowerCase() !== 'không' && !report.blockers.includes('bình thường') && !report.blockers.includes('không có'));

                      return (
                        <div 
                          className="log-timeline-card" 
                          key={report.id}
                          style={{ 
                            borderLeft: isAlert ? '3px solid var(--color-danger)' : '1px solid var(--border-color)',
                            background: isAlert ? 'rgba(239, 68, 68, 0.02)' : 'rgba(30, 41, 59, 0.2)'
                          }}
                        >
                          <div className="log-timeline-header">
                            <div>
                              <span className="log-timeline-reporter">{report.reporterName}</span>
                              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginLeft: '0.5rem' }}>
                                ({dept ? dept.name : 'N/A'})
                              </span>
                            </div>
                            <span className="log-timeline-date">{report.date}</span>
                          </div>

                          <div className="log-content-section">
                            <div className="log-content-label">Đã hoàn thành</div>
                            <div className="log-content-body">{report.doneToday}</div>
                          </div>

                          <div className="log-content-section">
                            <div className="log-content-label">Dự kiến ngày mai</div>
                            <div className="log-content-body">{report.plannedTomorrow}</div>
                          </div>

                          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.75rem', borderTop: '1px solid rgba(255,255,255,0.03)', paddingTop: '0.5rem' }}>
                            <div>
                              <div className="log-content-label">Khó khăn / Nghẽn</div>
                              <div className="log-content-body" style={{ color: report.blockers && (report.blockers.includes('nghiêm trọng') || report.blockers.includes('tắc nghẽn') || report.blockers.includes('lỗi')) ? 'var(--color-danger)' : 'var(--text-secondary)' }}>
                                {report.blockers || <span style={{ fontStyle: 'italic', color: 'var(--text-muted)' }}>Không có</span>}
                              </div>
                            </div>
                            <div>
                              <div className="log-content-label">Nhân sự bộ phận</div>
                              <div className="log-content-body">
                                {report.resourceStatus === 'lacking' && <span style={{ color: 'var(--color-warning)', fontWeight: 600 }}>🔴 Thiếu nhân sự</span>}
                                {report.resourceStatus === 'excess' && <span style={{ color: 'var(--color-info)' }}>🟡 Nhàn rỗi</span>}
                                {report.resourceStatus === 'adequate' && <span style={{ color: 'var(--color-success)' }}>🟢 Đầy đủ</span>}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ------------------------------------------------------------- */}
        {/* 4. DISCUSSIONS & CHAT TAB */}
        {/* ------------------------------------------------------------- */}
        {currentTab === 'chat' && (
          <div>
            <header className="page-header">
              <div className="page-title">
                <h1>Trung tâm Trao đổi & Tương tác</h1>
                <p>Hội thoại nội bộ được lọc theo chức quyền, giúp hạn chế nhiễu thông tin.</p>
              </div>
            </header>

            <div className="glass-panel" style={{ padding: '1.5rem' }}>
              <div className="chat-container-layout">
                {/* Left Channels (Filtered by Role permissions) */}
                <div className="chat-channels" style={{ borderRight: '1px solid var(--border-color)', paddingRight: '1rem' }}>
                  <h3 style={{ fontSize: '0.85rem', textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: '0.75rem', letterSpacing: '0.5px' }}>
                    Kênh Thảo Luận
                  </h3>
                  
                  <button 
                    onClick={() => setSelectedChannel('global')}
                    className={`channel-btn ${selectedChannel === 'global' ? 'active' : ''}`}
                  >
                    📢 Kênh chung công ty
                  </button>

                  {/* Tech channel */}
                  {(currentUser.role === 'ceo' || currentUser.departmentId === 'tech') && (
                    <button 
                      onClick={() => setSelectedChannel('tech')}
                      className={`channel-btn ${selectedChannel === 'tech' ? 'active' : ''}`}
                    >
                      💻 Phòng Kỹ thuật
                    </button>
                  )}

                  {/* Marketing channel */}
                  {(currentUser.role === 'ceo' || currentUser.departmentId === 'marketing') && (
                    <button 
                      onClick={() => setSelectedChannel('marketing')}
                      className={`channel-btn ${selectedChannel === 'marketing' ? 'active' : ''}`}
                    >
                      🎨 Phòng Marketing
                    </button>
                  )}

                  {/* Sales channel */}
                  {(currentUser.role === 'ceo' || currentUser.departmentId === 'sales') && (
                    <button 
                      onClick={() => setSelectedChannel('sales')}
                      className={`channel-btn ${selectedChannel === 'sales' ? 'active' : ''}`}
                    >
                      💰 Phòng Kinh doanh
                    </button>
                  )}

                  {/* CS channel */}
                  {(currentUser.role === 'ceo' || currentUser.departmentId === 'cs') && (
                    <button 
                      onClick={() => setSelectedChannel('cs')}
                      className={`channel-btn ${selectedChannel === 'cs' ? 'active' : ''}`}
                    >
                      🎧 CSKH
                    </button>
                  )}
                </div>

                {/* Right Chat messages */}
                <div className="chat-window">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '0.6rem 1rem', background: 'rgba(255,255,255,0.02)', borderBottom: '1px solid var(--border-color)', borderRadius: '8px 8px 0 0' }}>
                    <span style={{ fontSize: '0.85rem', fontWeight: 600 }}>
                      💬 Kênh #{selectedChannel === 'global' ? 'chung' : departments.find(d => d.id === selectedChannel)?.name}
                    </span>
                    <button 
                      className="btn btn-secondary" 
                      style={{ padding: '0.2rem 0.5rem', fontSize: '0.7rem' }}
                      onClick={handleExportChat}
                      title="Tải toàn bộ hội thoại của kênh này dưới dạng CSV"
                    >
                      📥 Xuất chat (CSV)
                    </button>
                  </div>
                  <div className="chat-messages">
                    {currentChannelMessages.length === 0 ? (
                      <div style={{ textAlign: 'center', padding: '4rem 1rem', color: 'var(--text-muted)' }}>
                        <p style={{ fontSize: '0.85rem' }}>Chưa có thảo luận nào trong kênh này. Hãy bắt đầu tin nhắn đầu tiên!</p>
                      </div>
                    ) : (
                      currentChannelMessages.map(msg => {
                        const isOwn = msg.senderName === currentUser.name;
                        const isSys = msg.senderName === 'Hệ thống OCC' || msg.senderName === 'Cảnh báo Điểm nghẽn';

                        return (
                          <div 
                            key={msg.id} 
                            className={`chat-message-bubble ${isOwn ? 'own' : ''}`}
                            style={{ 
                              alignSelf: isOwn ? 'flex-end' : 'flex-start',
                              background: isSys 
                                ? 'rgba(239, 68, 68, 0.05)' 
                                : isOwn 
                                  ? 'rgba(99, 102, 241, 0.2)' 
                                  : 'rgba(255, 255, 255, 0.03)',
                              border: isSys 
                                ? '1px solid rgba(239, 68, 68, 0.15)' 
                                : isOwn 
                                  ? '1px solid rgba(99, 102, 241, 0.25)' 
                                  : '1px solid rgba(255, 255, 255, 0.05)',
                              maxWidth: isSys ? '100%' : '75%'
                            }}
                          >
                            <div className="chat-message-meta">
                              <div>
                                <span className="chat-message-sender" style={{ color: isSys ? 'var(--color-danger)' : 'inherit' }}>
                                  {msg.senderName}
                                </span>
                                <span className="chat-message-role" style={{ marginLeft: '0.5rem' }}>
                                  ({msg.senderRole})
                                </span>
                              </div>
                              <span className="chat-message-time">{msg.timestamp}</span>
                            </div>
                            <div className="chat-message-content" style={{ whiteSpace: 'pre-wrap' }}>
                              {msg.content}
                              {msg.fileName && (
                                <div 
                                  className="file-attachment-card"
                                  style={{ 
                                    marginTop: '0.5rem', 
                                    background: 'rgba(0,0,0,0.2)', 
                                    border: '1px solid rgba(255,255,255,0.05)', 
                                    borderRadius: '6px', 
                                    padding: '0.5rem', 
                                    display: 'flex', 
                                    flexDirection: 'column', 
                                    gap: '0.5rem',
                                    maxWidth: '280px'
                                  }}
                                >
                                  {msg.fileType?.startsWith('image/') ? (
                                    <img 
                                      src={msg.fileData} 
                                      alt={msg.fileName} 
                                      style={{ maxWidth: '100%', maxHeight: '150px', borderRadius: '4px', objectFit: 'contain' }} 
                                    />
                                  ) : (
                                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                      <span style={{ fontSize: '1.5rem' }}>📄</span>
                                      <div style={{ display: 'flex', flexDirection: 'column', minWidth: 0, width: '100%' }}>
                                        <span style={{ fontSize: '0.8rem', fontWeight: 600, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }} title={msg.fileName}>
                                          {msg.fileName}
                                        </span>
                                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                                          {msg.fileType || 'Tài liệu'}
                                        </span>
                                      </div>
                                    </div>
                                  )}
                                  <button 
                                    className="btn btn-secondary" 
                                    style={{ width: '100%', padding: '0.2rem', fontSize: '0.7rem', display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '0.25rem' }}
                                    onClick={() => {
                                      const link = document.createElement('a');
                                      link.href = msg.fileData || '';
                                      link.download = msg.fileName || 'download';
                                      document.body.appendChild(link);
                                      link.click();
                                      document.body.removeChild(link);
                                    }}
                                  >
                                    📥 Tải xuống
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })
                    )}
                    <div ref={messagesEndRef} />
                  </div>

                  {/* Selected file preview */}
                  {selectedFile && (
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(245, 158, 11, 0.05)', padding: '0.5rem 1rem', borderTop: '1px solid rgba(245, 158, 11, 0.15)', fontSize: '0.78rem' }}>
                      <span style={{ color: 'var(--color-warning)', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        📎 File đính kèm sẵn sàng gửi: <strong>{selectedFile.name}</strong>
                      </span>
                      <button 
                        className="btn" 
                        style={{ background: 'transparent', color: 'var(--text-muted)', padding: '0 0.25rem', border: 'none', cursor: 'pointer' }} 
                        onClick={() => setSelectedFile(null)}
                      >
                        ✕ Hủy
                      </button>
                    </div>
                  )}

                  {/* Chat input */}
                  <div className="chat-input-area">
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      style={{ display: 'none' }} 
                      onChange={handleFileChange} 
                    />
                    <button 
                      className="btn btn-secondary flex-align-center" 
                      style={{ padding: '0.5rem 0.75rem', display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: '38px' }}
                      onClick={() => fileInputRef.current?.click()}
                      title="Chọn tệp đính kèm (Hình ảnh, PDF, Tài liệu...)"
                    >
                      📎
                    </button>
                    <input 
                      type="text" 
                      className="form-control chat-input" 
                      placeholder={`Gửi tin nhắn vào kênh #${selectedChannel === 'global' ? 'chung' : departments.find(d => d.id === selectedChannel)?.name}...`}
                      value={chatInput}
                      onChange={e => setChatInput(e.target.value)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleSendMessage();
                      }}
                    />
                    <button className="btn btn-primary flex-align-center" onClick={handleSendMessage}>
                      <Send size={14} />
                      Gửi
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>
    </div>
  );
}
