import type { Identity } from "@/providers/auth-provider";
import { languages, useChangeLocale, useLocale, type Locale } from "@/i18n";
import { useGetIdentity, useLogout } from "@refinedev/core";
import {
  GlobalOutlined,
  LogoutOutlined,
  MoonOutlined,
  SunOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { Button, Layout, Popover, Select, Space, theme } from "antd";
import { useState } from "react";
import { useNavigate } from "react-router";
import { useColorMode } from "../color-mode";
import { CustomAvatar } from "../custom-avatar";
import { Text } from "../text";
import { useT } from "../use-t";

export const Header = () => {
  const { token } = theme.useToken();
  const t = useT();
  const { mode, setMode } = useColorMode();
  const locale = useLocale();
  const changeLocale = useChangeLocale();
  const { data: user } = useGetIdentity<Identity>();
  const { mutate: logout } = useLogout();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);

  const menu = (
    <div style={{ display: "flex", flexDirection: "column", minWidth: 220 }}>
      <div style={{ padding: "12px 16px" }}>
        <Text strong style={{ display: "block" }}>
          {user?.email}
        </Text>
        <Text type="secondary" size="xs">
          {user?.firmName}
          {user?.role ? ` · ${t(user.role === "Admin" ? "admin" : "member")}` : ""}
        </Text>
      </div>
      <div
        style={{
          borderTop: `1px solid ${token.colorBorderSecondary}`,
          padding: 4,
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        <Button
          type="text"
          block
          icon={<TeamOutlined />}
          style={{ textAlign: "start", justifyContent: "flex-start" }}
          onClick={() => {
            setOpen(false);
            navigate("/team");
          }}
        >
          {t("team")}
        </Button>
        <Button
          type="text"
          danger
          block
          icon={<LogoutOutlined />}
          style={{ textAlign: "start", justifyContent: "flex-start" }}
          onClick={() => logout()}
        >
          {t("signOut")}
        </Button>
      </div>
    </div>
  );

  return (
    <Layout.Header
      style={{
        backgroundColor: token.colorBgElevated,
        display: "flex",
        justifyContent: "flex-end",
        alignItems: "center",
        padding: "0 24px",
        height: 64,
        position: "sticky",
        top: 0,
        zIndex: 999,
        borderBottom: `1px solid ${token.colorBorderSecondary}`,
      }}
    >
      <Space align="center" size="middle">
        <Select<Locale>
          value={locale}
          onChange={changeLocale}
          variant="borderless"
          suffixIcon={<GlobalOutlined />}
          popupMatchSelectWidth={false}
          aria-label={t("language")}
          options={languages.map((l) => ({ value: l.id, label: l.name }))}
        />
        <Button
          type="text"
          shape="circle"
          aria-label="Theme"
          icon={mode === "light" ? <MoonOutlined /> : <SunOutlined />}
          onClick={() => setMode(mode === "light" ? "dark" : "light")}
        />
        <Popover
          placement="bottomRight"
          trigger="click"
          open={open}
          onOpenChange={setOpen}
          content={menu}
          styles={{ body: { padding: 0 } }}
        >
          <CustomAvatar
            name={user?.email}
            size="default"
            style={{ cursor: "pointer" }}
          />
        </Popover>
      </Space>
    </Layout.Header>
  );
};
