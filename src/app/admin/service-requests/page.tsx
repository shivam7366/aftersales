"use client";
import { useEffect, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Select,
  Space,
  Tag,
  message,
  Typography,
  Drawer,
  Descriptions,
  Timeline,
  Alert,
  Input,
} from "antd";
import {
  EyeOutlined,
  UserSwitchOutlined,
  StopOutlined,
  CloseCircleOutlined,
} from "@ant-design/icons";
import DashboardLayout from "@/components/layouts/DashboardLayout";
import { authApi, serviceRequestApi } from "@/lib/api";
import { detailFromResponse, listFromResponse } from "@/lib/apiResponse";
import dayjs from "dayjs";

const { Title, Text } = Typography;
const { Option } = Select;

const statusColors: Record<string, string> = {
  pending: "orange",
  visit_charge_pending: "red",
  visit_charge_paid: "blue",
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

/** Matches backend assignable statuses (pre-assignment workflow). */
const ASSIGNABLE_STATUSES = [
  "pending",
  "visit_charge_pending",
  "visit_charge_paid",
];

function canAssignRequest(record: { status: string }) {
  return ASSIGNABLE_STATUSES.includes(record.status);
}

function canStaffClose(status: string) {
  return ["resolved", "quote_payment_paid", "in_progress"].includes(status);
}

function canRejectRequestStatus(status: string) {
  return !["closed", "rejected"].includes(status);
}

export default function AdminServiceRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [professionals, setProfessionals] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignOpen, setAssignOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();
  const [rejectServiceForm] = Form.useForm();
  const [rejectServiceOpen, setRejectServiceOpen] = useState(false);

  const fetchAll = async () => {
    setLoading(true);
    try {
      const res = await serviceRequestApi.list();
      setRequests(listFromResponse(res));

      try {
        const profRes = await authApi.adminListUsers({
          role: "service_professional",
        });
        setProfessionals(profRes.data.data || []);
      } catch {
        setProfessionals([]);
        message.warning("Could not load service professionals list.");
      }
    } catch {
      message.error("Failed to load service requests");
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

  const openAssign = (record: any) => {
    setSelected(record);
    form.resetFields();
    setAssignOpen(true);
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

  const handleAssign = async (values: { professional_uuid: string }) => {
    if (!selected) return;
    setSaving(true);
    try {
      await serviceRequestApi.assign(selected.uuid, values);
      message.success("Request assigned successfully");
      setAssignOpen(false);
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to assign");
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
      title: "Visit Charge",
      dataIndex: "visit_charge",
      key: "visit_charge",
      render: (v: string) => (v ? `₹${v}` : "Free"),
    },
    {
      title: "Visit Date",
      dataIndex: "preferred_visit_date",
      key: "preferred_visit_date",
    },
    {
      title: "Assigned To",
      dataIndex: "assigned_to_name",
      key: "assigned_to_name",
      render: (n: string) => n || <Text type="secondary">Unassigned</Text>,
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
          {canAssignRequest(record) && (
            <Button
              size="small"
              type="primary"
              icon={<UserSwitchOutlined />}
              onClick={() => openAssign(record)}
            >
              Assign
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <DashboardLayout role="admin">
      <Title level={3} style={{ marginBottom: 24 }}>
        All Service Requests
      </Title>

      {professionals.length === 0 && !loading && (
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="No service professionals found. Create users with the Service Professional role in User management before assigning requests."
        />
      )}

      <Table
        columns={columns}
        dataSource={requests}
        rowKey="uuid"
        loading={loading}
        scroll={{ x: true }}
      />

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

      {/* Assign Modal */}
      <Modal
        title="Assign Service Professional"
        open={assignOpen}
        onCancel={() => setAssignOpen(false)}
        footer={null}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAssign}
          style={{ marginTop: 16 }}
        >
          {professionals.length === 0 && (
            <Alert
              type="warning"
              showIcon
              style={{ marginBottom: 16 }}
              message="No service professionals exist yet. Add them under User management, then refresh this page."
            />
          )}
          <Form.Item
            name="professional_uuid"
            label="Select Professional"
            rules={[{ required: true }]}
          >
            <Select
              placeholder="Choose a service professional"
              disabled={professionals.length === 0}
              showSearch
              optionFilterProp="children"
            >
              {professionals.map((p) => (
                <Option key={p.uuid} value={p.uuid}>
                  {p.first_name} {p.last_name} ({p.email})
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item style={{ textAlign: "right", marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setAssignOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={saving}>
                Assign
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
              {canAssignRequest(selected) && (
                <Button
                  type="primary"
                  icon={<UserSwitchOutlined />}
                  onClick={() => openAssign(selected)}
                >
                  Assign professional
                </Button>
              )}
              {canStaffClose(selected.status) && (
                <Button
                  icon={<CloseCircleOutlined />}
                  onClick={handleCloseByStaff}
                >
                  Close request
                </Button>
              )}
              {canRejectRequestStatus(selected.status) && (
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
              <Descriptions.Item label="Assigned To">
                {selected.assigned_to_name || "Not assigned"}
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
