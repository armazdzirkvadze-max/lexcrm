import { getNameInitials, getRandomColorFromString } from "@/utilities";
import { Avatar, type AvatarProps } from "antd";
import { memo } from "react";

type Props = AvatarProps & { name?: string };

export const CustomAvatar = memo(function CustomAvatar({
  name = "",
  style,
  ...rest
}: Props) {
  return (
    <Avatar
      alt={name}
      size="small"
      style={{
        backgroundColor: rest.src ? "transparent" : getRandomColorFromString(name),
        display: "flex",
        alignItems: "center",
        border: "none",
        flexShrink: 0,
        ...style,
      }}
      {...rest}
    >
      {getNameInitials(name)}
    </Avatar>
  );
});
