-- -------------------------------------------------------------
-- HỆ THỐNG ĐIỀU HÀNH OCC - DATABASE SCHEMA INITIALIZATION
-- -------------------------------------------------------------

-- Tạo Cơ sở dữ liệu nếu chưa tồn tại
CREATE DATABASE IF NOT EXISTS `occ_db` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE `occ_db`;

-- 1. BẢNG PHÒNG BAN (departments)
CREATE TABLE IF NOT EXISTS `departments` (
  `id` VARCHAR(50) NOT NULL,
  `name` VARCHAR(100) NOT NULL,
  `manager` VARCHAR(100) NOT NULL,
  `staff_count` INT DEFAULT 0,
  `target_speed` INT DEFAULT 80,
  `actual_speed` INT DEFAULT 80,
  `status` VARCHAR(20) DEFAULT 'on-track',
  `lack_of_staff` TINYINT(1) DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. BẢNG TÀI KHOẢN NGƯỜI DÙNG (users)
CREATE TABLE IF NOT EXISTS `users` (
  `id` VARCHAR(50) NOT NULL, -- Mã nhân viên cũng chính là ID đăng nhập
  `password` VARCHAR(100) NOT NULL, -- Ban đầu bằng với ID
  `name` VARCHAR(100) NOT NULL,
  `role` VARCHAR(20) NOT NULL, -- 'employee', 'manager', 'ceo'
  `department_id` VARCHAR(50) NULL,
  `is_first_login` TINYINT(1) DEFAULT 1,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_users_departments` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. BẢNG CÔNG VIỆC (tasks)
CREATE TABLE IF NOT EXISTS `tasks` (
  `id` VARCHAR(50) NOT NULL,
  `title` VARCHAR(255) NOT NULL,
  `assignee_id` VARCHAR(50) NOT NULL,
  `department_id` VARCHAR(50) NOT NULL,
  `status` VARCHAR(20) DEFAULT 'todo', -- 'todo', 'in-progress', 'completed', 'blocked'
  `speed` VARCHAR(20) DEFAULT 'normal', -- 'fast', 'normal', 'slow'
  `issue_description` TEXT DEFAULT NULL,
  `lack_of_staff` TINYINT(1) DEFAULT 0,
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_tasks_departments` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_tasks_users` FOREIGN KEY (`assignee_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. BẢNG BÁO CÁO NGÀY (daily_reports)
CREATE TABLE IF NOT EXISTS `daily_reports` (
  `id` VARCHAR(50) NOT NULL,
  `date` DATE NOT NULL,
  `reporter_id` VARCHAR(50) NOT NULL,
  `department_id` VARCHAR(50) NOT NULL,
  `done_today` TEXT NOT NULL,
  `planned_tomorrow` TEXT NOT NULL,
  `blockers` TEXT DEFAULT NULL,
  `resource_status` VARCHAR(20) DEFAULT 'adequate', -- 'adequate', 'lacking', 'excess'
  PRIMARY KEY (`id`),
  CONSTRAINT `fk_reports_departments` FOREIGN KEY (`department_id`) REFERENCES `departments` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reports_users` FOREIGN KEY (`reporter_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. BẢNG TIN NHẮN THẢO LUẬN (chat_messages)
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` VARCHAR(50) NOT NULL,
  `sender_name` VARCHAR(100) NOT NULL,
  `sender_role` VARCHAR(100) NOT NULL,
  `content` TEXT NOT NULL,
  `timestamp` VARCHAR(20) NOT NULL,
  `channel` VARCHAR(50) NOT NULL,
  `created_at` TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP(3),
  `file_name` VARCHAR(255) DEFAULT NULL,
  `file_type` VARCHAR(100) DEFAULT NULL,
  `file_data` LONGTEXT DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- -------------------------------------------------------------
-- NẠP DỮ LIỆU MẪU BAN ĐẦU (SEED DATA)
-- -------------------------------------------------------------

SET FOREIGN_KEY_CHECKS = 0;
TRUNCATE TABLE `chat_messages`;
TRUNCATE TABLE `daily_reports`;
TRUNCATE TABLE `tasks`;
TRUNCATE TABLE `users`;
TRUNCATE TABLE `departments`;
SET FOREIGN_KEY_CHECKS = 1;

-- Seed dữ liệu departments
INSERT INTO `departments` (`id`, `name`, `manager`, `staff_count`, `target_speed`, `actual_speed`, `status`, `lack_of_staff`) VALUES
('tech', 'Phòng Kỹ thuật', 'Nguyễn Văn Hùng (CTO)', 8, 90, 92, 'on-track', 0),
('marketing', 'Phòng Marketing', 'Trần Thị Mai (CMO)', 3, 85, 60, 'warning', 1),
('sales', 'Phòng Kinh doanh', 'Lê Hoàng Nam (Sales Director)', 12, 85, 88, 'on-track', 0),
('cs', 'Chăm sóc Khách hàng', 'Phạm Minh Châu (CS Lead)', 6, 90, 45, 'danger', 0);

-- Seed dữ liệu users (Tài khoản mẫu: ID và Mật khẩu ban đầu trùng nhau, is_first_login = 1)
INSERT INTO `users` (`id`, `password`, `name`, `role`, `department_id`, `is_first_login`) VALUES
('CEO001', 'CEO001', 'Trần Việt Anh', 'ceo', NULL, 1),

('MGR001', 'MGR001', 'Nguyễn Văn Hùng', 'manager', 'tech', 1),
('MGR002', 'MGR002', 'Trần Thị Mai', 'manager', 'marketing', 1),
('MGR003', 'MGR003', 'Lê Hoàng Nam', 'manager', 'sales', 1),
('MGR004', 'MGR004', 'Phạm Minh Châu', 'manager', 'cs', 1),

('EMP101', 'EMP101', 'Đỗ Anh Tuấn', 'employee', 'tech', 1),
('EMP102', 'EMP102', 'Hoàng Quốc Việt', 'employee', 'tech', 1),
('EMP103', 'EMP103', 'Phạm Thanh Sơn', 'employee', 'tech', 1),

('EMP201', 'EMP201', 'Nguyễn Hoài Nam', 'employee', 'marketing', 1),
('EMP202', 'EMP202', 'Lê Thu Trang', 'employee', 'marketing', 1),

('EMP301', 'EMP301', 'Nguyễn Tấn Đạt', 'employee', 'sales', 1),
('EMP302', 'EMP302', 'Vũ Thị Hồng', 'employee', 'sales', 1),

('EMP401', 'EMP401', 'Bùi Thị Hà', 'employee', 'cs', 1);

-- Seed dữ liệu tasks
INSERT INTO `tasks` (`id`, `title`, `assignee_id`, `department_id`, `status`, `speed`, `issue_description`, `lack_of_staff`) VALUES
('t-1', 'Nâng cấp hệ thống máy chủ dữ liệu', 'EMP101', 'tech', 'in-progress', 'normal', NULL, 0),
('t-2', 'Sửa lỗi rò rỉ bộ nhớ trên Web app', 'EMP102', 'tech', 'completed', 'fast', NULL, 0),
('t-3', 'Tích hợp cổng thanh toán mới', 'EMP103', 'tech', 'in-progress', 'fast', NULL, 0),
('m-1', 'Thiết kế ấn phẩm truyền thông sự kiện tháng 8', 'EMP201', 'marketing', 'blocked', 'slow', 'Thiếu nhân sự Designer hỗ trợ làm ấn phẩm chính, khối lượng công việc quá tải.', 1),
('m-2', 'Chạy chiến dịch quảng cáo Facebook Ads', 'EMP202', 'marketing', 'in-progress', 'normal', NULL, 0),
('s-1', 'Tiếp cận 15 khách hàng doanh nghiệp lớn', 'EMP301', 'sales', 'in-progress', 'fast', NULL, 0),
('s-2', 'Ký kết hợp đồng đối tác với tập đoàn VNG', 'MGR003', 'sales', 'completed', 'normal', NULL, 0),
('s-3', 'Chăm sóc và gia hạn hợp đồng khách hàng cũ', 'EMP302', 'sales', 'todo', 'normal', NULL, 0),
('c-1', 'Xử lý khiếu nại về lỗi hóa đơn hệ thống', 'EMP401', 'cs', 'blocked', 'slow', 'Hệ thống hóa đơn thanh toán bị lỗi API từ phía ngân hàng liên kết, khách hàng gọi phàn nàn liên tục nhưng chưa có phương án xử lý từ Tech.', 0),
('c-2', 'Tập huấn kỹ năng chăm sóc khách hàng VIP', 'MGR004', 'cs', 'todo', 'normal', NULL, 0);

-- Seed dữ liệu daily_reports
INSERT INTO `daily_reports` (`id`, `date`, `reporter_id`, `department_id`, `done_today`, `planned_tomorrow`, `blockers`, `resource_status`) VALUES
('r-1', '2026-08-04', 'MGR001', 'tech', 'Đã hoàn thành sửa lỗi bộ nhớ trên Web App. Tiếp tục chạy kiểm thử cổng thanh toán mới.', 'Triển khai nâng cấp máy chủ dữ liệu vào ban đêm. Tích hợp xong cổng thanh toán.', 'Không có vấn đề gì lớn. Mọi thứ đang diễn ra đúng tiến độ.', 'adequate'),
('r-2', '2026-08-04', 'MGR002', 'marketing', 'Chạy chiến dịch FB Ads đạt 70% KPI ngày. Dự án thiết kế ấn phẩm tháng 8 bị chậm.', 'Tiếp tục tối ưu chi phí quảng cáo. Lên layout nháp cho ấn phẩm truyền thông.', 'Nghiêm trọng: Thiếu nhân sự designer (vừa nghỉ việc chưa tuyển mới kịp), khối lượng thiết kế quá lớn dẫn đến tắc nghẽn.', 'lacking'),
('r-3', '2026-08-04', 'MGR003', 'sales', 'Đạt thỏa thuận ký kết hợp đồng với VNG. Tiếp cận thành công 3 đối tác mới.', 'Ký kết hợp đồng VNG. Họp đội nhóm Sales để đẩy mạnh doanh số khách hàng mới.', 'Bình thường. Quy trình pháp lý duyệt hợp đồng hơi chậm nhưng vẫn trong tầm kiểm soát.', 'adequate'),
('r-4', '2026-08-04', 'MGR004', 'cs', 'Ghi nhận 42 trường hợp lỗi hóa đơn và phản hồi của khách hàng. Chưa thể xử lý triệt để.', 'Tiếp tục giải trình và xoa dịu khách hàng. Đợi phản hồi xử lý lỗi hệ thống.', 'Tắc nghẽn nghiêm trọng: Lỗi API ngân hàng khiến khách hàng không thanh toán được. Cần phòng Kỹ thuật hỗ trợ gấp.', 'adequate');

-- Seed dữ liệu chat_messages
INSERT INTO `chat_messages` (`id`, `sender_name`, `sender_role`, `content`, `timestamp`, `channel`, `created_at`) VALUES
('msg-1', 'Phạm Minh Châu', 'Trưởng bộ phận CS', 'Chào cả nhà, hiện tại CS đang quá tải do lỗi API ngân hàng liên kết, khách gọi cháy máy. Nhờ bên Kỹ thuật kiểm tra gấp giúp em ạ!', '15:30', 'global', '2026-08-04 15:30:00.000'),
('msg-2', 'Nguyễn Văn Hùng', 'CTO', 'Anh nhận thông tin rồi nhé Châu. Tuấn đang kiểm tra log API ngân hàng, sẽ phản hồi sớm nhất có thể trong chiều nay.', '15:35', 'global', '2026-08-04 15:35:00.000'),
('msg-3', 'Trần Thị Mai', 'Trưởng bộ phận Marketing', 'Hôm nay bên Marketing bị trễ tiến độ thiết kế ấn phẩm sự kiện do thiếu designer. Có phòng ban nào có nhân sự hỗ trợ được thiết kế Canva đơn giản không ạ?', '16:00', 'global', '2026-08-04 16:00:00.000'),
('msg-4', 'Lê Hoàng Nam', 'Trưởng bộ phận Sales', 'Bên Sales có bạn Vy làm Canva khá tốt, để anh bảo Vy qua hỗ trợ Mai thiết kế banner phụ nhé.', '16:15', 'global', '2026-08-04 16:15:00.000'),
('msg-5', 'Trần Thị Mai', 'Trưởng bộ phận Marketing', 'Thế thì tốt quá! Cảm ơn anh Nam nhiều nhé, cứu cánh kịp thời.', '16:18', 'global', '2026-08-04 16:18:00.000');
