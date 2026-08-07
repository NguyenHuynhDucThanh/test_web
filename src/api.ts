import { io } from 'socket.io-client';
import type { Department, Task, DailyReport, ChatMessage, User } from './types';

const API_BASE = 'http://localhost:5000/api';

// Socket connection to backend
export const socket = io('http://localhost:5000');

// HTTP REST API Calls
export const api = {
  // Auth
  async login(username: string, password: string): Promise<User> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Đăng nhập thất bại');
    }
    return res.json();
  },

  async changePassword(userId: string, newPassword: string): Promise<{ message: string }> {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, newPassword })
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Thay đổi mật khẩu thất bại');
    }
    return res.json();
  },

  // Users
  async getUsers(): Promise<User[]> {
    const res = await fetch(`${API_BASE}/users`);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async createUser(user: { id: string; name: string; role: string; departmentId: string | null }): Promise<void> {
    const res = await fetch(`${API_BASE}/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(user)
    });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Tạo tài khoản thất bại');
    }
  },

  // Departments
  async getDepartments(): Promise<Department[]> {
    const res = await fetch(`${API_BASE}/departments`);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  // Tasks
  async getTasks(userId?: string, userRole?: string): Promise<Task[]> {
    let url = `${API_BASE}/tasks`;
    if (userId && userRole) {
      url += `?userId=${encodeURIComponent(userId)}&userRole=${encodeURIComponent(userRole)}`;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async createTask(task: Task): Promise<void> {
    const res = await fetch(`${API_BASE}/tasks`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(task)
    });
    if (!res.ok) throw new Error(await res.text());
  },

  async updateTask(
    id: string, 
    fields: { status: Task['status']; speed: Task['speed']; issueDescription?: string; lackOfStaff?: boolean; assigneeId?: string }
  ): Promise<void> {
    const res = await fetch(`${API_BASE}/tasks/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(fields)
    });
    if (!res.ok) throw new Error(await res.text());
  },

  async deleteTask(id: string): Promise<void> {
    const res = await fetch(`${API_BASE}/tasks/${id}`, {
      method: 'DELETE'
    });
    if (!res.ok) throw new Error(await res.text());
  },

  // Daily Reports
  async getReports(userId?: string, userRole?: string): Promise<DailyReport[]> {
    let url = `${API_BASE}/reports`;
    if (userId && userRole) {
      url += `?userId=${encodeURIComponent(userId)}&userRole=${encodeURIComponent(userRole)}`;
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async createReport(report: DailyReport): Promise<void> {
    const res = await fetch(`${API_BASE}/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(report)
    });
    if (!res.ok) throw new Error(await res.text());
  },

  // Chat Messages
  async getMessages(channel?: string): Promise<ChatMessage[]> {
    const url = channel ? `${API_BASE}/messages?channel=${channel}` : `${API_BASE}/messages`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  },

  async createMessage(msg: ChatMessage): Promise<void> {
    const res = await fetch(`${API_BASE}/messages`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(msg)
    });
    if (!res.ok) throw new Error(await res.text());
  }
};
