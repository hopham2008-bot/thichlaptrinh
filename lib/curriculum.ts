import { programLessons } from "./program-lessons";

export type Language = "python" | "javascript";
export type CourseLanguage = Language | "c" | "cpp" | "csharp" | "objectivec" | "pascal" | "sql";
export type Track = CourseLanguage | "algorithms";
export type Case = { args: unknown[]; expected: unknown };
type BaseLesson = {
  id: string;
  track: Track;
  language: CourseLanguage;
  title: string;
  concept: string;
  exercise: string;
  rules: string[];
  filename: string;
  starter: string;
  hint: string;
};
export type PracticeLesson = BaseLesson & { kind?: "practice"; language: Language; fn: string; tests: Case[] };
export type ProgramCase = { input: string; expected: string };
export type ProgramLesson = BaseLesson & { kind: "program"; language: Exclude<CourseLanguage, Language>; tests: ProgramCase[] };
export type Lesson = PracticeLesson | ProgramLesson;

export const tracks = {
  python: { name: "Python", tag: "PY", topic: "Python cơ bản", description: "Cú pháp, vòng lặp và xử lý dữ liệu." },
  javascript: { name: "JavaScript", tag: "JS", topic: "JavaScript cơ bản", description: "Hàm, chuỗi và mảng." },
  c: { name: "C", tag: "C", topic: "Ngôn ngữ C", description: "Cú pháp, biến và vòng lặp." },
  cpp: { name: "C++", tag: "C++", topic: "C++ cơ bản", description: "Hàm, vector và thư viện chuẩn." },
  csharp: { name: "C#", tag: "C#", topic: "C# cơ bản", description: "Kiểu dữ liệu, phương thức và danh sách." },
  objectivec: { name: "Objective-C", tag: "OC", topic: "Objective-C cơ bản", description: "Đối tượng và thông điệp." },
  pascal: { name: "Pascal", tag: "PAS", topic: "Pascal cơ bản", description: "Biến, điều kiện và vòng lặp." },
  sql: { name: "SQL", tag: "SQL", topic: "SQL cơ bản", description: "Truy vấn, lọc và nhóm dữ liệu." },
  algorithms: { name: "Tìm kiếm", tag: "DS", topic: "Thuật toán tìm kiếm", description: "Tìm kiếm tuyến tính và tìm kiếm nhị phân." },
} as const;
export const languageTracks = ["python", "javascript", "c", "cpp", "csharp", "objectivec", "pascal", "sql"] as const;

export const lessons: Lesson[] = [
  {
    id: "python-loop", track: "python", language: "python",
    title: "Vòng lặp for", concept: "Vòng lặp for duyệt qua từng phần tử. Trong Python, range(a, b) bắt đầu tại a và dừng ngay trước b. Một biến tích lũy giúp bạn giữ lại tổng sau mỗi vòng lặp.",
    exercise: "Viết hàm sum_to(n) trả về tổng các số nguyên từ 1 đến n.",
    rules: ["n là số nguyên không âm.", "Nếu n bằng 0, hàm trả về 0.", "Trả về kết quả bằng return."],
    fn: "sum_to", filename: "main.py",
    starter: "def sum_to(n):\n    total = 0\n    # Cộng từng số từ 1 đến n vào total\n    \n    return total\n",
    tests: [{ args: [5], expected: 15 }, { args: [0], expected: 0 }, { args: [1], expected: 1 }, { args: [10], expected: 55 }],
    hint: "Nếu n = 5, range(1, 5) chỉ tạo các số 1, 2, 3, 4. Thử điều chỉnh điểm dừng và cập nhật total bên trong vòng lặp.",
  },
  {
    id: "python-filter", track: "python", language: "python",
    title: "Điều kiện và danh sách", concept: "Bạn có thể duyệt một danh sách bằng for và dùng if để quyết định có xử lý từng giá trị hay không. Liên kết hai cấu trúc này để đếm phần tử thỏa điều kiện.",
    exercise: "Viết hàm count_positive(nums) trả về số phần tử dương trong danh sách nums.",
    rules: ["Danh sách có thể rỗng.", "Số 0 không được đếm."],
    fn: "count_positive", filename: "main.py",
    starter: "def count_positive(nums):\n    count = 0\n    # Duyệt danh sách và đếm số lớn hơn 0\n    \n    return count\n",
    tests: [{ args: [[-2, 0, 3, 5]], expected: 2 }, { args: [[]], expected: 0 }, { args: [[0, -3]], expected: 0 }, { args: [[4, 4, 0, 2]], expected: 3 }],
    hint: "Xét từng phần tử x. Vì 0 không dương, điều kiện cần dùng x > 0.",
  },
  {
    id: "js-string", track: "javascript", language: "javascript",
    title: "Hàm và chuỗi", concept: "Một hàm JavaScript nhận đầu vào qua tham số. Phương thức trim() bỏ khoảng trắng ở hai đầu chuỗi và toLowerCase() chuyển các chữ cái sang chữ thường.",
    exercise: "Viết hàm cleanName(name) chuẩn hóa tên bằng cách bỏ khoảng trắng ở hai đầu và chuyển chữ hoa thành chữ thường.",
    rules: ["name luôn là chuỗi.", "Giữ nguyên khoảng trắng ở giữa các từ."],
    fn: "cleanName", filename: "main.js",
    starter: "function cleanName(name) {\n  // Chuẩn hóa chuỗi rồi trả về kết quả\n  return name;\n}\n",
    tests: [{ args: ["  LE VY  "], expected: "le vy" }, { args: [""], expected: "" }, { args: ["  Data  Science  "], expected: "data  science" }, { args: ["MiXeD"], expected: "mixed" }],
    hint: "Cả trim() và toLowerCase() đều trả về chuỗi. Bạn có thể gọi phương thức thứ hai trên kết quả của phương thức thứ nhất.",
  },
  {
    id: "js-array", track: "javascript", language: "javascript",
    title: "Duyệt mảng", concept: "Bạn có thể đi qua mọi phần tử của mảng bằng for…of. Toán tử % lấy số dư, nên x % 2 === 0 kiểm tra x có chia hết cho 2 hay không.",
    exercise: "Viết hàm sumEven(nums) trả về tổng các số chẵn trong mảng nums.",
    rules: ["Mảng có thể chứa số nguyên âm và số 0.", "Tổng của mảng rỗng bằng 0."],
    fn: "sumEven", filename: "main.js",
    starter: "function sumEven(nums) {\n  let total = 0;\n  // Duyệt mảng và chỉ cộng các số chẵn\n  \n  return total;\n}\n",
    tests: [{ args: [[1, 2, 3, 4]], expected: 6 }, { args: [[]], expected: 0 }, { args: [[-4, -1, 2]], expected: -2 }, { args: [[3, 5, 7]], expected: 0 }],
    hint: "Dùng for (const x of nums), rồi kiểm tra x % 2 === 0 trước khi cộng vào total.",
  },
  {
    id: "linear-search", track: "algorithms", language: "python",
    title: "Tìm kiếm tuyến tính", concept: "Tìm kiếm tuyến tính kiểm tra các phần tử theo thứ tự từ đầu đến cuối. Khi thấy giá trị cần tìm, bạn có thể trả về ngay. Trường hợp xấu nhất cần duyệt n phần tử, tức O(n).",
    exercise: "Viết hàm linear_search(nums, target) trả về chỉ số đầu tiên chứa target.",
    rules: ["Chỉ số bắt đầu từ 0.", "Trả về -1 khi không tìm thấy.", "Mảng đầu vào có thể chưa sắp xếp."],
    fn: "linear_search", filename: "search.py",
    starter: "def linear_search(nums, target):\n    # Duyệt lần lượt các chỉ số của nums\n    \n    return -1\n",
    tests: [{ args: [[7, 4, 9], 4], expected: 1 }, { args: [[], 1], expected: -1 }, { args: [[5, 1, 5], 5], expected: 0 }, { args: [[1, 2], 3], expected: -1 }],
    hint: "Duyệt i qua range(len(nums)). Đặt return -1 sau vòng lặp để hàm kiểm tra hết danh sách.",
  },
  {
    id: "binary-search", track: "algorithms", language: "python",
    title: "Tìm kiếm nhị phân", concept: "Khi danh sách đã sắp xếp, so sánh giá trị giữa với mục tiêu giúp bỏ một nửa khoảng tìm kiếm ở mỗi vòng. Thuật toán dùng O(log n) bước trong trường hợp xấu nhất.",
    exercise: "Viết hàm binary_search(nums, target) trả về chỉ số của target trong danh sách tăng dần.",
    rules: ["Danh sách gồm các số nguyên phân biệt.", "Chỉ số bắt đầu từ 0. Trả về -1 nếu không tìm thấy.", "Dùng hai cận tìm kiếm và cập nhật cận sau mỗi lần so sánh."],
    fn: "binary_search", filename: "search.py",
    starter: "def binary_search(nums, target):\n    left, right = 0, len(nums) - 1\n    # So sánh target với phần tử ở giữa hai cận\n    \n    return -1\n",
    tests: [{ args: [[1, 3, 5, 7, 9], 7], expected: 3 }, { args: [[], 1], expected: -1 }, { args: [[4], 4], expected: 0 }, { args: [[1, 3, 5, 7], 8], expected: -1 }],
    hint: "Khi left <= right, tính mid = (left + right) // 2. Nếu nums[mid] nhỏ hơn target, đặt left = mid + 1. Làm tương tự với cận phải.",
  },
  ...programLessons,
];

export const lessonsFor = (track: Track) => lessons.filter((lesson) => lesson.track === track);
export const languageName = (language: CourseLanguage) => tracks[language].name;
export const formatValue = (value: unknown) => value === undefined ? "undefined" : JSON.stringify(value);
export const formatCall = (lesson: PracticeLesson, test: Case) => lesson.fn + "(" + test.args.map(formatValue).join(", ") + ")";
