import { levels } from "./levels";
export function arcadeTutorContext(id: unknown) {
  const level = levels.find(item => item.id === id);
  if (!level) return undefined;
  return {
    name: level.name, mission: level.mission, map: level.map,
    legend: "# tường; S bắt đầu nhìn phải; G cổng; * sao bắt buộc; K chìa khóa bắt buộc; D cửa cần khóa.",
    api: "moveUp(), moveDown(), moveLeft(), moveRight() là API có sẵn, đi một ô và quay mặt theo hướng đó. isWallAhead() nhìn theo hướng hiện tại; isWallUp/Down/Left/Right() là cảm biến tuyệt đối. hasKey(), isAtGoal() trả boolean. Không yêu cầu học viên định nghĩa lại API. Chỉ có JavaScript giới hạn: let/const số và boolean, if/else, for, while, break, hàm không tham số. Không có mảng, đối tượng hay thư viện. Chỉ gợi ý, không viết chương trình giải toàn bộ màn.",
  };
}
