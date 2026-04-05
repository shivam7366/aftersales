"use client";
import { useEffect, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  InputNumber,
  Space,
  Tag,
  message,
  Typography,
  Drawer,
  Descriptions,
  Timeline,
} from "antd";
import {
  EyeOutlined,
  PlayCircleOutlined,
  SendOutlined,
  CheckCircleOutlined,
  StopOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons";
import DashboardLayout from "@/components/layouts/DashboardLayout";
import { serviceRequestApi } from "@/lib/api";
import { detailFromResponse, listFromResponse } from "@/lib/apiResponse";
import dayjs from "dayjs";

const { Title, Text } = Typography;

const statusColors: Record<string, string> = {
  assigned: "cyan",
  in_progress: "processing",
  quote_sent: "purple",
  quote_approved: "geekblue",
  quote_payment_pending: "volcano",
  quote_payment_paid: "lime",
  resolved: "green",
  closed: "default",
  rejected: "error",
};

const PRO_CAN_SEND_QUOTE = [
  "in_progress",
  "quote_sent",
  "quote_approved",
  "quote_payment_pending",
  "quote_payment_paid",
];

function canProSendQuote(status: string) {
  return PRO_CAN_SEND_QUOTE.includes(status);
}

function canProCloseStaff(status: string) {
  return ["resolved", "quote_payment_paid", "in_progress"].includes(status);
}

function canRejectService(status: string) {
  return !["closed", "rejected"].includes(status);
}

export default function ProfessionalServiceRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [detailOpen, setDetailOpen] = useState(false);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [quoteForm] = Form.useForm();
  const [resolveForm] = Form.useForm();
  const [rejectServiceForm] = Form.useForm();
  const [rejectServiceOpen, setRejectServiceOpen] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const res = await serviceRequestApi.list();
      setRequests(listFromResponse(res));
    } catch {
      message.error("Failed to load requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const viewDetail = async (uuid: string) => {
    try {
      const res = await serviceRequestApi.retrieve(uuid);
      const detail = detailFromResponse(res);
      if (!detail) {
        message.error("Failed to load details");
        return;
      }
      setSelected(detail);
      setDetailOpen(true);
    } catch {
      message.error("Failed to load details");
    }
  };

  const handleStartWork = async (uuid: string) => {
    try {
      await serviceRequestApi.startWork(uuid);
      message.success("Marked as in progress");
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    }
  };

  const handleSendQuote = async (values: { parts_charge: number }) => {
    if (!selected) return;
    setSaving(true);
    try {
      await serviceRequestApi.sendQuote(selected.uuid, values);
      message.success("Quote sent to customer");
      setQuoteOpen(false);
      fetchAll();
      if (detailOpen) viewDetail(selected.uuid);
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const handleRejectService = async (values: { reason?: string }) => {
    if (!selected) return;
    setSaving(true);
    try {
      await serviceRequestApi.rejectRequest(selected.uuid, values);
      message.success("Request rejected");
      setRejectServiceOpen(false);
      setDetailOpen(false);
      rejectServiceForm.resetFields();
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const handleCloseByStaff = async () => {
    if (!selected) return;
    setSaving(true);
    try {
      await serviceRequestApi.closeByStaff(selected.uuid);
      message.success("Request closed");
      setDetailOpen(false);
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const handleResolve = async (values: { resolution_notes: string }) => {
    if (!selected) return;
    setSaving(true);
    try {
      await serviceRequestApi.resolve(selected.uuid, values);
      message.success("Request marked as resolved");
      setResolveOpen(false);
      setDetailOpen(false);
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: "Device",
      dataIndex: "device_name",
      key: "device_name",
      render: (t: string, r: any) => `${t} (${r.device_brand})`,
    },
    {
      title: "Type",
      dataIndex: "service_type",
      key: "service_type",
      render: (t: string) => <Tag>{t.toUpperCase()}</Tag>,
    },
    {
      title: "Priority",
      dataIndex: "priority",
      key: "priority",
      render: (p: string) => (
        <Tag
          color={p === "urgent" ? "red" : p === "high" ? "orange" : "default"}
        >
          {p.toUpperCase()}
        </Tag>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      key: "status",
      render: (s: string) => (
        <Tag color={statusColors[s]}>{s.replace(/_/g, " ").toUpperCase()}</Tag>
      ),
    },
    {
      title: "Visit Date",
      dataIndex: "preferred_visit_date",
      key: "preferred_visit_date",
    },
    {
      title: "Actions",
      key: "actions",
      render: (_: any, record: any) => (
        <Space>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => viewDetail(record.uuid)}
          >
            View
          </Button>
          {record.status === "assigned" && (
            <Button
              size="small"
              type="primary"
              icon={<PlayCircleOutlined />}
              onClick={() => handleStartWork(record.uuid)}
            >
              Start Work
            </Button>
          )}
          {canProSendQuote(record.status) && (
            <Button
              size="small"
              icon={<SendOutlined />}
              onClick={() => {
                setSelected(record);
                quoteForm.resetFields();
                setQuoteOpen(true);
              }}
            >
              {record.status === "in_progress"
                ? "Send Quote"
                : "Update quote"}
            </Button>
          )}
          {record.status === "quote_payment_paid" && (
            <Button
              size="small"
              type="primary"
              icon={<CheckCircleOutlined />}
              onClick={() => {
                setSelected(record);
                resolveForm.resetFields();
                setResolveOpen(true);
              }}
            >
              Resolve
            </Button>
          )}
          {canProCloseStaff(record.status) && (
            <Button
              size="small"
              icon={<CloseCircleOutlined />}
              onClick={async () => {
                try {
                  await serviceRequestApi.closeByStaff(record.uuid);
                  message.success("Closed");
                  fetchAll();
                } catch (err: any) {
                  message.error(err.response?.data?.message || "Failed");
                }
              }}
            >
              Close
            </Button>
          )}
          {canRejectService(record.status) && (
            <Button
              size="small"
              danger
              icon={<StopOutlined />}
              onClick={() => {
                setSelected(record);
                rejectServiceForm.resetFields();
                setRejectServiceOpen(true);
              }}
            >
              Reject
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <DashboardLayout role="professional">
      <Title level={3} style={{ marginBottom: 24 }}>
        Assigned Requests
      </Title>

      <Table
        columns={columns}
        dataSource={requests}
        rowKey="uuid"
        loading={loading}
        scroll={{ x: true }}
      />

      {/* Send Quote Modal */}
      <Modal
        title="Reject service request"
        open={rejectServiceOpen}
        onCancel={() => setRejectServiceOpen(false)}
        footer={null}
      >
        <Form
          form={rejectServiceForm}
          layout="vertical"
          onFinish={handleRejectService}
          style={{ marginTop: 16 }}
        >
          <Form.Item name="reason" label="Reason (optional)">
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item style={{ textAlign: "right", marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setRejectServiceOpen(false)}>Cancel</Button>
              <Button type="primary" danger htmlType="submit" loading={saving}>
                Reject request
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="Send Quote to Customer"
        open={quoteOpen}
        onCancel={() => setQuoteOpen(false)}
        footer={null}
      >
        <Form
          form={quoteForm}
          layout="vertical"
          onFinish={handleSendQuote}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            name="parts_charge"
            label="Parts Charge (₹)"
            rules={[{ required: true, type: "number", min: 0 }]}
          >
            <InputNumber
              min={0}
              style={{ width: "100%" }}
              placeholder="Enter parts cost"
              prefix="₹"
            />
          </Form.Item>
          <Form.Item style={{ textAlign: "right", marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setQuoteOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={saving}>
                Send Quote
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Resolve Modal */}
      <Modal
        title="Resolve Service Request"
        open={resolveOpen}
        onCancel={() => setResolveOpen(false)}
        footer={null}
      >
        <Form
          form={resolveForm}
          layout="vertical"
          onFinish={handleResolve}
          style={{ marginTop: 16 }}
        >
          <Form.Item
            name="resolution_notes"
            label="Resolution Notes"
            rules={[
              { required: true, message: "Please provide resolution notes" },
            ]}
          >
            <Input.TextArea
              rows={4}
              placeholder="Describe what was done to resolve the issue"
            />
          </Form.Item>
          <Form.Item style={{ textAlign: "right", marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setResolveOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={saving}>
                Mark Resolved
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Detail Drawer */}
      <Drawer
        title="Service Request Details"
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        width={560}
        extra={
          selected ? (
            <Space wrap>
              {canProSendQuote(selected.status) && (
                <Button
                  type="primary"
                  icon={<SendOutlined />}
                  onClick={() => {
                    quoteForm.resetFields();
                    setQuoteOpen(true);
                  }}
                >
                  {selected.status === "in_progress"
                    ? "Send quote"
                    : "Update quote"}
                </Button>
              )}
              {selected.status === "quote_payment_paid" && (
                <Button
                  type="primary"
                  icon={<CheckCircleOutlined />}
                  onClick={() => {
                    resolveForm.resetFields();
                    setResolveOpen(true);
                  }}
                >
                  Resolve
                </Button>
              )}
              {canProCloseStaff(selected.status) && (
                <Button icon={<CloseCircleOutlined />} onClick={handleCloseByStaff}>
                  Close request
                </Button>
              )}
              {canRejectService(selected.status) && (
                <Button
                  danger
                  icon={<StopOutlined />}
                  onClick={() => {
                    rejectServiceForm.resetFields();
                    setRejectServiceOpen(true);
                  }}
                >
                  Reject request
                </Button>
              )}
            </Space>
          ) : null
        }
      >
        {selected && (
          <>
            <Descriptions
              bordered
              column={1}
              size="small"
              style={{ marginBottom: 24 }}
            >
              <Descriptions.Item label="Device">
                {selected.device_name} ({selected.device_brand})
              </Descriptions.Item>
              <Descriptions.Item label="Serial">
                {selected.device_serial}
              </Descriptions.Item>
              <Descriptions.Item label="Type">
                <Tag>{selected.service_type?.toUpperCase()}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Status">
                <Tag color={statusColors[selected.status]}>
                  {selected.status?.replace(/_/g, " ").toUpperCase()}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Issue">
                {selected.issue_description}
              </Descriptions.Item>
              <Descriptions.Item label="Visit Date">
                {selected.preferred_visit_date || "Not set"}
              </Descriptions.Item>
              <Descriptions.Item label="Visit Charge">
                {selected.visit_charge ? `₹${selected.visit_charge}` : "Free"}
              </Descriptions.Item>
              {selected.parts_charge && (
                <Descriptions.Item label="Parts Charge">
                  ₹{selected.parts_charge}
                </Descriptions.Item>
              )}
              {selected.total_charge != null && (
                <Descriptions.Item label="Total (visit + parts, informational)">
                  ₹{selected.total_charge}
                </Descriptions.Item>
              )}
              {selected.resolution_notes && (
                <Descriptions.Item label="Resolution">
                  {selected.resolution_notes}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Title level={5}>Activity Log</Title>
            {(selected.activities?.length ?? 0) > 0 ? (
              <Timeline
                items={selected.activities!.map((a: any) => ({
                  children: (
                    <div>
                      <Text strong>{a.user_name}</Text>
                      {a.to_status && (
                        <Tag
                          style={{ marginLeft: 8 }}
                          color={statusColors[a.to_status]}
                        >
                          {a.to_status.replace(/_/g, " ").toUpperCase()}
                        </Tag>
                      )}
                      <br />
                      <Text type="secondary" style={{ fontSize: 12 }}>
                        {a.comment}
                      </Text>
                      <br />
                      <Text type="secondary" style={{ fontSize: 11 }}>
                        {dayjs(a.created_at).format("DD MMM YYYY, HH:mm")}
                      </Text>
                    </div>
                  ),
                }))}
              />
            ) : (
              <Text type="secondary">No activity entries yet.</Text>
            )}
          </>
        )}
      </Drawer>
    </DashboardLayout>
  );
}
