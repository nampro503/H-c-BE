import { Avatar } from "antd";
import { avatarColor, initials } from "../utils";

export function EmployeeAvatar({
  name,
  size,
}: {
  name: string;
  size?: number;
}) {
  return (
    <Avatar
      size={size}
      style={{
        backgroundColor: avatarColor(name),
        flexShrink: 0,
      }}
    >
      {initials(name)}
    </Avatar>
  );
}
