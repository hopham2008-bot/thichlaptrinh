export type Level = {
  id: number; name: string; concept: string; difficulty: string; map: string[];
  mission: string; instructions: string; hints: [string, string, string];
  reference: number; maxSteps: number; starter: string; lessonId: string;
};

// # wall, S start (facing right), G exit, * required star, K key, D locked door.
export const levels: Level[] = [
  { id: 1, name: "First Step", concept: "Lệnh tuần tự", difficulty: "Dễ", map: ["#####", "#S.G#", "#####"], reference: 2, maxSteps: 12,
    mission: "Đưa robot tới cổng xanh.", instructions: "Mỗi lệnh moveRight() di chuyển sang phải đúng một ô.",
    hints: ["Robot làm theo thứ tự các lệnh.", "Cổng nằm bên phải robot, cách hai ô.", "Dùng hai lệnh di chuyển sang phải, mỗi lệnh kết thúc bằng ;."],
    starter: "// Đưa robot tới cổng\nmoveRight();\n", lessonId: "js-string" },
  { id: 2, name: "Straight Path", concept: "Vòng lặp for", difficulty: "Dễ", map: ["#########", "#S.....G#", "#########"], reference: 6, maxSteps: 24,
    mission: "Đi hết hành lang bằng vòng lặp.", instructions: "for (let i = 0; i < n; i++) lặp khối lệnh n lần.",
    hints: ["Vòng lặp giúp tránh viết cùng một lệnh nhiều lần.", "Đếm sáu ô từ điểm bắt đầu tới cổng.", "Thay số lần lặp trong code mẫu; kiểm tra điều kiện i < n."],
    starter: "for (let i = 0; i < 2; i++) {\n  moveRight();\n}\n", lessonId: "python-loop" },
  { id: 3, name: "Collect the Stars", concept: "Chuỗi hành động", difficulty: "Dễ", map: ["#######", "#S.*..#", "#####.#", "#G.*..#", "#######"], reference: 10, maxSteps: 35,
    mission: "Thu thập cả hai ngôi sao rồi tới cổng.", instructions: "Đi qua ô sao để thu thập. Cổng chỉ mở khi đủ sao.",
    hints: ["Đường đi có hình chữ U.", "Đi ngang ở hàng trên, xuống cạnh phải rồi trở lại bên trái.", "Chia hành trình thành ba đoạn; dùng for cho mỗi đoạn thẳng."],
    starter: "// Thu thập sao bằng cách đi qua ô có sao\nmoveRight();\n", lessonId: "python-loop" },
  { id: 4, name: "Avoid the Walls", concept: "Điều kiện if/else", difficulty: "Vừa", map: ["#######", "#S#...#", "#.#.#G#", "#...###", "#######"], reference: 9, maxSteps: 36,
    mission: "Vòng qua các bức tường để đến cổng.", instructions: "isWallRight() kiểm tra ô bên phải. isWallAhead() kiểm tra hướng robot đang nhìn.",
    hints: ["Cảm biến trả về true hoặc false.", "Ngay bên phải điểm bắt đầu là tường. Hãy đi xuống trước.", "Dùng if/else để chọn lối trống; đi vòng dưới bức tường đầu tiên rồi lên trên."],
    starter: "if (isWallAhead()) {\n  moveDown();\n} else {\n  moveRight();\n}\n", lessonId: "python-filter" },
  { id: 5, name: "Find the Key", concept: "Trạng thái và điều kiện", difficulty: "Vừa", map: ["########", "#S..D.G#", "#.#.####", "#K..####", "########"], reference: 9, maxSteps: 40,
    mission: "Nhặt chìa khóa K trước khi đi qua cửa D.", instructions: "hasKey() cho biết robot đã nhặt chìa khóa chưa. Chìa khóa được giữ đến hết màn.",
    hints: ["Không thể đi qua cửa khóa nếu chưa có chìa.", "Chìa khóa nằm dưới vị trí bắt đầu.", "Đi xuống nhặt K, trở lại hành lang trên rồi đi qua D. Dùng hasKey() trước khi chọn đường."],
    starter: "while (!hasKey()) {\n  moveDown();\n}\n// Tiếp tục tìm cổng\n", lessonId: "python-filter" },
  { id: 6, name: "Reusable Commands", concept: "Hàm tự định nghĩa", difficulty: "Vừa", map: ["########", "#S..####", "###...##", "#####.G#", "########"], reference: 7, maxSteps: 28,
    mission: "Vượt bậc thang, dùng hàm để tái sử dụng lệnh.", instructions: "Khai báo function tenHam() { ... }, rồi gọi tenHam();. MVP hỗ trợ hàm không tham số.",
    hints: ["Có hai đoạn đi ngang dài bằng nhau.", "Tạo một hàm đi sang phải hai lần.", "Gọi hàm, xuống một ô, gọi lại hàm; quan sát đoạn cuối để tới cổng."],
    starter: "function twoRight() {\n  moveRight();\n  moveRight();\n}\ntwoRight();\n", lessonId: "js-string" },
  { id: 7, name: "Maze Explorer", concept: "Vòng lặp while", difficulty: "Khó", map: ["#########", "#S......#", "#######.#", "#.......#", "#.#######", "#......G#", "#########"], reference: 22, maxSteps: 66,
    mission: "Khám phá đường ngoằn ngoèo đến cổng.", instructions: "while (!isWallRight()) di chuyển dọc hành lang sang phải khi kết hợp moveRight().",
    hints: ["Mê cung gồm ba hành lang ngang.", "Dừng vòng lặp trước tường, đổi hướng tại lối nối.", "Đi phải hết đường, xuống hai ô, đi trái hết đường, xuống hai ô, rồi tới cổng."],
    starter: "while (!isWallRight()) {\n  moveRight();\n}\n", lessonId: "binary-search" },
  { id: 8, name: "Shortest Path", concept: "Ý tưởng BFS", difficulty: "Khó", map: ["#########", "#S..#..G#", "#.#.#.#.#", "#.#...#.#", "#.......#", "#########"], reference: 10, maxSteps: 50,
    mission: "Tìm đường ngắn nhất. Mốc ba sao là đường tối ưu do BFS tính.", instructions: "BFS xét các ô cách điểm đầu 1 bước, rồi 2 bước… Hãy vạch đường trên lưới trước khi viết lệnh. MVP chưa hỗ trợ mảng/hàng đợi trong code.",
    hints: ["So sánh các lối đi theo số ô phải qua.", "Đường vòng qua phía dưới bức tường giữa ngắn hơn đi sát đáy.", "Từ điểm đầu đi phải hai ô, xuống hai ô, qua lối giữa rồi lên phía cổng."],
    starter: "// Lập kế hoạch đường ngắn nhất trước khi chạy\nmoveRight();\n", lessonId: "linear-search" },
  { id: 9, name: "Smart Navigation", concept: "Thuật toán theo trạng thái", difficulty: "Khó", map: ["#########", "#S..#..G#", "#.#.#D#.#", "#*..K...#", "#.#.#.#.#", "#...#...#", "#########"], reference: 10, maxSteps: 60,
    mission: "Thu thập sao và chìa khóa, chọn đường đến cổng.", instructions: "Kết hợp cảm biến tường, hasKey() và vòng lặp. Có nhiều đường đi hợp lệ.",
    hints: ["Mục tiêu gồm vị trí và các vật phẩm đã thu thập.", "Ngôi sao nằm bên dưới điểm xuất phát; chìa khóa ở hàng giữa.", "Sau khi nhặt sao, đi dọc hành lang giữa tới K, rồi tìm lối lên phía cổng."],
    starter: "// Thu thập đủ vật phẩm trước khi thoát\nif (!hasKey()) {\n  moveDown();\n}\n", lessonId: "binary-search" },
  { id: 10, name: "Final Escape", concept: "Tổng hợp và tối ưu", difficulty: "Thử thách", map: ["###########", "#S..#....G#", "#.#.#.###D#", "#*#...#...#", "#.###.#.#.#", "#...K...#*#", "###########"], reference: 20, maxSteps: 90,
    mission: "Thu thập hai sao, chìa khóa và thoát khỏi mê cung cuối.", instructions: "Chia bài toán thành các chặng. Hàm, vòng lặp và cảm biến có thể kết hợp trong một chương trình.",
    hints: ["Đừng chỉ tìm đường tới cổng; phải lấy đủ vật phẩm.", "Sao thứ nhất ở bên trái, K ở hàng dưới, sao thứ hai ở bên phải.", "Tới hàng dưới để lấy K, vòng qua hành lang giữa sang phía phải, nhặt sao cuối rồi lên qua cửa."],
    starter: "function descend() {\n  while (!isWallDown()) {\n    moveDown();\n  }\n}\ndescend();\n", lessonId: "binary-search" },
];
