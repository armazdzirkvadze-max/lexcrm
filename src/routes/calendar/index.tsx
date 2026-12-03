import { EventTypeTag, eventColor, useOptions } from "@/components/tags";
import { Text } from "@/components/text";
import { useT } from "@/components/use-t";
import { EVENT_TYPES, type CalEvent, type Case } from "@/lib/types";
import { dateField } from "@/utilities";
import { useModalForm, useSelect } from "@refinedev/antd";
import { useDelete, useList } from "@refinedev/core";
import { EnvironmentOutlined, PlusOutlined } from "@ant-design/icons";
import {
  Badge,
  Button,
  Calendar,
  Card,
  Col,
  DatePicker,
  Empty,
  Form,
  Input,
  InputNumber,
  List,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  TimePicker,
  Typography,
} from "antd";
import dayjs, { type Dayjs } from "dayjs";
import { useState } from "react";

const timeField = {
  getValueProps: (v?: string) => ({ value: v ? dayjs(v, "HH:mm") : undefined }),
  normalize: (d?: Dayjs | null) => (d ? d.format("HH:mm") : ""),
};

function EventFields() {
  const t = useT();
  const typeOptions = useOptions(EVENT_TYPES);
  const { selectProps: caseSelect } = useSelect<Case>({
    resource: "cases",
    optionLabel: "title",
    optionValue: "id",
    pagination: { mode: "off" },
  });
  return (
    <>
      <Form.Item label={t("title")} name="title" rules={[{ required: true, message: t("requiredField") }]}>
        <Input />
      </Form.Item>
      <Row gutter={16}>
        <Col xs={24} sm={12}>
          <Form.Item label={t("type")} name="type">
            <Select options={typeOptions} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item label={t("case_")} name="caseId">
            <Select {...caseSelect} allowClear placeholder={t("selectCase")} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={8}>
          <Form.Item label={t("date")} name="date" rules={[{ required: true, message: t("requiredField") }]} {...dateField}>
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={12} sm={8}>
          <Form.Item label={t("time")} name="time" {...timeField}>
            <TimePicker format="HH:mm" minuteStep={5} style={{ width: "100%" }} />
          </Form.Item>
        </Col>
        <Col xs={24} sm={8}>
          <Form.Item label={t("duration")} name="duration">
            <InputNumber min={0} step={15} style={{ width: "100%" }} />
          </Form.Item>
        </Col>
      </Row>
      <Form.Item label={t("location")} name="location">
        <Input />
      </Form.Item>
    </>
  );
}

export function CalendarPage() {
  const t = useT();
  const [month, setMonth] = useState(dayjs());
  const { result } = useList<CalEvent>({
    resource: "events",
    pagination: { mode: "off" },
    sorters: [{ field: "time", order: "asc" }],
  });
  const events = result?.data ?? [];
  const { mutate: remove } = useDelete();

  const create = useModalForm<CalEvent>({
    resource: "events",
    action: "create",
    redirect: false,
    successNotification: () => ({ message: t("eventSaved"), type: "success" }),
  });
  const edit = useModalForm<CalEvent>({
    resource: "events",
    action: "edit",
    redirect: false,
    successNotification: () => ({ message: t("eventSaved"), type: "success" }),
  });

  const openCreate = (date: Dayjs) => {
    create.show();
    create.formProps.form?.setFieldsValue({
      type: "Meeting",
      date: date.format("YYYY-MM-DD"),
      time: "10:00",
      duration: 60,
    });
  };

  const byDay = (d: Dayjs) => events.filter((e) => e.date === d.format("YYYY-MM-DD"));
  const today = dayjs().format("YYYY-MM-DD");
  const upcoming = events
    .filter((e) => e.date >= today)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))
    .slice(0, 8);

  return (
    <>
      <Space style={{ width: "100%", justifyContent: "space-between", marginBottom: 16 }} wrap>
        <Typography.Title level={4} style={{ margin: 0 }}>
          {t("calendar")}
        </Typography.Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={() => openCreate(dayjs())}>
          {t("addEvent")}
        </Button>
      </Space>
      <Row gutter={[24, 24]}>
        <Col xs={24} xl={17}>
          <Card size="small">
            <Calendar
              value={month}
              onPanelChange={setMonth}
              onSelect={(d, info) => {
                setMonth(d);
                if (info.source === "date") openCreate(d);
              }}
              cellRender={(d, info) => {
                if (info.type !== "date") return info.originNode;
                return (
                  <ul className="calendar-events">
                    {byDay(d).map((e) => (
                      <li
                        key={e.id}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          edit.show(e.id);
                        }}
                      >
                        <Badge color={eventColor(e.type)} text={`${e.time ? e.time + " " : ""}${e.title}`} />
                      </li>
                    ))}
                  </ul>
                );
              }}
            />
          </Card>
        </Col>
        <Col xs={24} xl={7}>
          <Card size="small" title={t("upcomingEvents")}>
            {upcoming.length ? (
              <List
                dataSource={upcoming}
                renderItem={(e) => (
                  <List.Item style={{ cursor: "pointer" }} onClick={() => edit.show(e.id)}>
                    <List.Item.Meta
                      avatar={<Badge color={eventColor(e.type)} />}
                      title={e.title}
                      description={
                        <Space direction="vertical" size={2}>
                          <Text size="xs" type="secondary">
                            {dayjs(e.date).format("ddd, MMM D")}
                            {e.time ? ` · ${e.time}` : ""}
                          </Text>
                          {e.location && (
                            <Text size="xs" type="secondary">
                              <EnvironmentOutlined /> {e.location}
                            </Text>
                          )}
                          <EventTypeTag value={e.type} />
                        </Space>
                      }
                    />
                  </List.Item>
                )}
              />
            ) : (
              <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t("noUpcomingEvents")} />
            )}
          </Card>
        </Col>
      </Row>

      <Modal {...create.modalProps} title={t("newEvent")} okText={t("save")} cancelText={t("cancel")} width={600}>
        <Form
          {...create.formProps}
          layout="vertical"
          onFinish={(v) => create.formProps.onFinish?.({ caseId: "", location: "", time: "", ...v })}
        >
          <EventFields />
        </Form>
      </Modal>
      <Modal
        {...edit.modalProps}
        title={t("editEvent")}
        width={600}
        footer={(_, { OkBtn, CancelBtn }) => (
          <Space style={{ width: "100%", justifyContent: "space-between" }}>
            <Popconfirm
              title={t("deleteEvent")}
              description={t("deleteEventMsg")}
              okText={t("delete")}
              cancelText={t("cancel")}
              onConfirm={() => {
                const id = edit.id;
                if (!id) return;
                remove(
                  {
                    resource: "events",
                    id,
                    successNotification: { message: t("eventDeleted"), type: "success" },
                  },
                  { onSuccess: () => edit.close() },
                );
              }}
            >
              <Button danger>{t("delete")}</Button>
            </Popconfirm>
            <Space>
              <CancelBtn />
              <OkBtn />
            </Space>
          </Space>
        )}
        okText={t("save")}
        cancelText={t("cancel")}
      >
        <Form {...edit.formProps} layout="vertical">
          <EventFields />
        </Form>
      </Modal>
    </>
  );
}
