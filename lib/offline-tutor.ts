import type { Feedback } from './review';
import type { Lesson } from './curriculum';
export function offlineTutor(question: string, feedback: Feedback | undefined, lesson?: Lesson): string {
  const q = question.toLocaleLowerCase('vi');
  if (!feedback) return 'Chưa có kết quả chạy code. Hãy xử lý thông báo lỗi của trình chạy trước; trợ giảng không suy đoán kết quả.';
  const diagnosis = feedback.title + '\n' + feedback.detail;
  if (/lỗi|loi/.test(q)) return diagnosis + '\nBước tiếp theo: ' + feedback.step;
  if (/logic|từng bước|tung buoc/.test(q)) return diagnosis + '\n1. ' + (lesson ? 'Đọc lại yêu cầu: ' + lesson.exercise : 'Ghi rõ đầu vào và kết quả bạn mong đợi.') + '\n2. Theo dõi giá trị các biến với một đầu vào nhỏ.\n3. ' + feedback.step + '\n4. Chạy lại sau mỗi thay đổi; kết quả mẫu không thay thế việc nộp bài.';
  if (!q.trim() || /gợi ý|goi y/.test(q)) return diagnosis + '\nGợi ý: ' + (lesson?.hint ?? feedback.step);
  return 'Trợ giảng theo quy tắc chưa hiểu câu hỏi tự do này. Bạn có thể chọn Gợi ý, Giải thích lỗi hoặc Kiểm tra logic.\n' + diagnosis + '\n' + feedback.step;
}
