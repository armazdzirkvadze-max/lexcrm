import { ConfigProvider, Typography } from "antd";
import type { ComponentProps } from "react";

const sizes = {
  xs: { fontSize: 12, lineHeight: 20 / 12 },
  sm: { fontSize: 14, lineHeight: 22 / 14 },
  md: { fontSize: 16, lineHeight: 24 / 16 },
  lg: { fontSize: 20, lineHeight: 28 / 20 },
  xl: { fontSize: 24, lineHeight: 32 / 24 },
  xxl: { fontSize: 30, lineHeight: 38 / 30 },
  xxxl: { fontSize: 38, lineHeight: 46 / 38 },
};

export type TextProps = { size?: keyof typeof sizes } & ComponentProps<
  typeof Typography.Text
>;

export const Text = ({ size = "sm", children, ...rest }: TextProps) => (
  <ConfigProvider theme={{ token: sizes[size] }}>
    <Typography.Text {...rest}>{children}</Typography.Text>
  </ConfigProvider>
);
