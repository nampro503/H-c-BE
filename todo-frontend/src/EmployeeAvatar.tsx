import { Avatar } from "antd";
import { AVATAR_COLORS, hash, initials } from "./employeeUi";

export function EmployeeAvatar({ name, size }: { name: string; size?: number }) {
  return (
    <Avatar
      size={size}
      style={{ backgroundColor: AVATAR_COLORS[hash(name) % AVATAR_COLORS.length], flexShrink: 0 }}
    >
      {initials(name)}
    </Avatar>
  );
}
