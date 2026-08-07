import type { Department, Task, DailyReport, ChatMessage } from './types';

export const initialDepartments: Department[] = [
  {
    id: 'tech',
    name: 'Phòng Kỹ thuật',
    manager: 'Nguyễn Văn Hùng (CTO)',
    staffCount: 8,
    targetSpeed: 90,
    actualSpeed: 92,
    status: 'on-track',
    lackOfStaff: false,
  },
  {
    id: 'marketing',
    name: 'Phòng Marketing',
    manager: 'Trần Thị Mai (CMO)',
    staffCount: 3,
    targetSpeed: 85,
    actualSpeed: 60,
    status: 'warning',
    lackOfStaff: true,
  },
  {
    id: 'sales',
    name: 'Phòng Kinh doanh',
    manager: 'Lê Hoàng Nam (Sales Director)',
    staffCount: 12,
    targetSpeed: 85,
    actualSpeed: 88,
    status: 'on-track',
    lackOfStaff: false,
  },
  {
    id: 'cs',
    name: 'Chăm sóc Khách hàng',
    manager: 'Phạm Minh Châu (CS Lead)',
    staffCount: 6,
    targetSpeed: 90,
    actualSpeed: 45,
    status: 'danger',
    lackOfStaff: false,
  }
];

export const initialTasks: Task[] = [
  // Tech
  {
    id: 't-1',
    title: 'Nâng cấp hệ thống máy chủ dữ liệu',
    assigneeId: 'u-e-tech1',
    assignee: 'Đỗ Anh Tuấn',
    departmentId: 'tech',
    status: 'in-progress',
    speed: 'normal',
  },
  {
    id: 't-2',
    title: 'Sửa lỗi rò rỉ bộ nhớ trên Web app',
    assigneeId: 'u-e-tech2',
    assignee: 'Hoàng Quốc Việt',
    departmentId: 'tech',
    status: 'completed',
    speed: 'fast',
  },
  {
    id: 't-3',
    title: 'Tích hợp cổng thanh toán mới',
    assigneeId: 'u-e-tech3',
    assignee: 'Phạm Thanh Sơn',
    departmentId: 'tech',
    status: 'in-progress',
    speed: 'fast',
  },
  
  // Marketing
  {
    id: 'm-1',
    title: 'Thiết kế ấn phẩm truyền thông sự kiện tháng 8',
    assigneeId: 'u-e-mkt1',
    assignee: 'Nguyễn Hoài Nam',
    departmentId: 'marketing',
    status: 'blocked',
    speed: 'slow',
    issueDescription: 'Thiếu nhân sự Designer hỗ trợ làm ấn phẩm chính, khối lượng công việc quá tải.',
    lackOfStaff: true,
  },
  {
    id: 'm-2',
    title: 'Chạy chiến dịch quảng cáo Facebook Ads',
    assigneeId: 'u-e-mkt2',
    assignee: 'Lê Thu Trang',
    departmentId: 'marketing',
    status: 'in-progress',
    speed: 'normal',
  },

  // Sales
  {
    id: 's-1',
    title: 'Tiếp cận 15 khách hàng doanh nghiệp lớn',
    assigneeId: 'u-e-sales1',
    assignee: 'Nguyễn Tấn Đạt',
    departmentId: 'sales',
    status: 'in-progress',
    speed: 'fast',
  },
  {
    id: 's-2',
    title: 'Ký kết hợp đồng đối tác với tập đoàn VNG',
    assigneeId: 'u-m-sales',
    assignee: 'Lê Hoàng Nam',
    departmentId: 'sales',
    status: 'completed',
    speed: 'normal',
  },
  {
    id: 's-3',
    title: 'Chăm sóc và gia hạn hợp đồng khách hàng cũ',
    assigneeId: 'u-e-sales2',
    assignee: 'Vũ Thị Hồng',
    departmentId: 'sales',
    status: 'todo',
    speed: 'normal',
  },

  // CS
  {
    id: 'c-1',
    title: 'Xử lý khiếu nại về lỗi hóa đơn hệ thống',
    assigneeId: 'u-e-cs1',
    assignee: 'Bùi Thị Hà',
    departmentId: 'cs',
    status: 'blocked',
    speed: 'slow',
    issueDescription: 'Hệ thống hóa đơn thanh toán bị lỗi API từ phía ngân hàng liên kết, khách hàng gọi phàn nàn liên tục nhưng chưa có phương án xử lý từ Tech.',
    lackOfStaff: false,
  },
  {
    id: 'c-2',
    title: 'Tập huấn kỹ năng chăm sóc khách hàng VIP',
    assigneeId: 'u-m-cs',
    assignee: 'Phạm Minh Châu',
    departmentId: 'cs',
    status: 'todo',
    speed: 'normal',
  }
];

export const initialDailyReports: DailyReport[] = [
  {
    id: 'r-1',
    date: '2026-08-04',
    reporterId: 'u-m-tech',
    reporterName: 'Nguyễn Văn Hùng',
    departmentId: 'tech',
    doneToday: 'Đã hoàn thành sửa lỗi bộ nhớ trên Web App. Tiếp tục chạy kiểm thử cổng thanh toán mới.',
    plannedTomorrow: 'Triển khai nâng cấp máy chủ dữ liệu vào ban đêm. Tích hợp xong cổng thanh toán.',
    blockers: 'Không có vấn đề gì lớn. Mọi thứ đang diễn ra đúng tiến độ.',
    resourceStatus: 'adequate',
  },
  {
    id: 'r-2',
    date: '2026-08-04',
    reporterId: 'u-m-marketing',
    reporterName: 'Trần Thị Mai',
    departmentId: 'marketing',
    doneToday: 'Chạy chiến dịch FB Ads đạt 70% KPI ngày. Dự án thiết kế ấn phẩm tháng 8 bị chậm.',
    plannedTomorrow: 'Tiếp tục tối ưu chi phí quảng cáo. Lên layout nháp cho ấn phẩm truyền thông.',
    blockers: 'Nghiêm trọng: Thiếu nhân sự designer (vừa nghỉ việc chưa tuyển mới kịp), khối lượng thiết kế quá lớn dẫn đến tắc nghẽn.',
    resourceStatus: 'lacking',
  },
  {
    id: 'r-3',
    date: '2026-08-04',
    reporterId: 'u-m-sales',
    reporterName: 'Lê Hoàng Nam',
    departmentId: 'sales',
    doneToday: 'Đạt thỏa thuận ký kết hợp đồng với VNG. Tiếp cận thành công 3 đối tác mới.',
    plannedTomorrow: 'Ký kết hợp đồng VNG. Họp đội nhóm Sales để đẩy mạnh doanh số khách hàng mới.',
    blockers: 'Bình thường. Quy trình pháp lý duyệt hợp đồng hơi chậm nhưng vẫn trong tầm kiểm soát.',
    resourceStatus: 'adequate',
  },
  {
    id: 'r-4',
    date: '2026-08-04',
    reporterId: 'u-m-cs',
    reporterName: 'Phạm Minh Châu',
    departmentId: 'cs',
    doneToday: 'Ghi nhận 42 trường hợp lỗi hóa đơn và phản hồi của khách hàng. Chưa thể xử lý triệt để.',
    plannedTomorrow: 'Tiếp tục giải trình và xoa dịu khách hàng. Đợi phản hồi xử lý lỗi hệ thống.',
    blockers: 'Tắc nghẽn nghiêm trọng: Lỗi API ngân hàng khiến khách hàng không thanh toán được. Cần phòng Kỹ thuật hỗ trợ gấp.',
    resourceStatus: 'adequate',
  }
];

export const initialChatMessages: ChatMessage[] = [
  {
    id: 'msg-1',
    senderName: 'Phạm Minh Châu',
    senderRole: 'Trưởng bộ phận CS',
    content: 'Chào cả nhà, hiện tại CS đang quá tải do lỗi API ngân hàng liên kết, khách gọi cháy máy. Nhờ bên Kỹ thuật kiểm tra gấp giúp em ạ!',
    timestamp: '15:30',
    channel: 'global',
  },
  {
    id: 'msg-2',
    senderName: 'Nguyễn Văn Hùng',
    senderRole: 'CTO',
    content: 'Anh nhận thông tin rồi nhé Châu. Tuấn đang kiểm tra log API ngân hàng, sẽ phản hồi sớm nhất có thể trong chiều nay.',
    timestamp: '15:35',
    channel: 'global',
  },
  {
    id: 'msg-3',
    senderName: 'Trần Thị Mai',
    senderRole: 'Trưởng bộ phận Marketing',
    content: 'Hôm nay bên Marketing bị trễ tiến độ thiết kế ấn phẩm sự kiện do thiếu designer. Có phòng ban nào có nhân sự hỗ trợ được thiết kế Canva đơn giản không ạ?',
    timestamp: '16:00',
    channel: 'global',
  },
  {
    id: 'msg-4',
    senderName: 'Lê Hoàng Nam',
    senderRole: 'Trưởng bộ phận Sales',
    content: 'Bên Sales có bạn Vy làm Canva khá tốt, để anh bảo Vy qua hỗ trợ Mai thiết kế banner phụ nhé.',
    timestamp: '16:15',
    channel: 'global',
  },
  {
    id: 'msg-5',
    senderName: 'Trần Thị Mai',
    senderRole: 'Trưởng bộ phận Marketing',
    content: 'Thế thì tốt quá! Cảm ơn anh Nam nhiều nhé, cứu cánh kịp thời.',
    timestamp: '16:18',
    channel: 'global',
  }
];
