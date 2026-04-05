"use client";
import { useEffect, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  Space,
  Tag,
  message,
  Typography,
  Drawer,
  Descriptions,
  Timeline,
  Upload,
  Popconfirm,
  List,
  Divider,
} from "antd";
import {
  PlusOutlined,
  EyeOutlined,
  UploadOutlined,
  CloseCircleOutlined,
  CheckCircleOutlined,
} from "@ant-design/icons";
import DashboardLayout from "@/components/layouts/DashboardLayout";
import { deviceApi, serviceRequestApi } from "@/lib/api";
import {
  detailFromResponse,
  documentsFromResponse,
  listFromResponse,
  resolveFileUrl,
} from "@/lib/apiResponse";
import { startRazorpayCheckout } from "@/lib/payments";
import type {
  Activity,
  ServiceRequest,
  ServiceRequestDocument,
} from "@/lib/types";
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

const DOCUMENT_UPLOAD_STATUSES = [
  "pending",
  "visit_charge_pending",
  "visit_charge_paid",
  "assigned",
  "in_progress",
];

export default function CustomerServiceRequestsPage() {
  const [requests, setRequests] = useState<any[]>([]);
  const [devices, setDevices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [createOpen, setCreateOpen] = useState(false);
  const [detailOpen, setDetailOpen] = useState(false);
  const [selected, setSelected] = useState<any>(null);
  const [saving, setSaving] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [rejectServiceOpen, setRejectServiceOpen] = useState(false);
  const [documents, setDocuments] = useState<ServiceRequestDocument[]>([]);
  const [docsLoading, setDocsLoading] = useState(false);
  const [payLoading, setPayLoading] = useState(false);
  const [form] = Form.useForm();
  const [rejectForm] = Form.useForm();
  const [rejectServiceForm] = Form.useForm();

  const fetchAll = async () => {
    setLoading(true);
    try {
      const [rRes, dRes] = await Promise.all([
        serviceRequestApi.list(),
        deviceApi.list(),
      ]);
      setRequests(listFromResponse(rRes));
      setDevices(dRes.data.data || []);
    } catch {
      message.error("Failed to load data");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAll();
  }, []);

  const loadDocuments = async (uuid: string) => {
    setDocsLoading(true);
    try {
      const res = await serviceRequestApi.listDocuments(uuid);
      const raw = documentsFromResponse(res) as ServiceRequestDocument[];
      setDocuments(raw);
    } catch {
      setDocuments([]);
    } finally {
      setDocsLoading(false);
    }
  };

  const viewDetail = async (uuid: string) => {
    try {
      const res = await serviceRequestApi.retrieve(uuid);
      const detail = detailFromResponse<ServiceRequest>(res);
      if (!detail) {
        message.error("Failed to load details");
        return;
      }
      setSelected(detail);
      setDetailOpen(true);
      await loadDocuments(uuid);
    } catch {
      message.error("Failed to load details");
    }
  };

  const handleDeleteDocument = async (docUuid: string) => {
    if (!selected) return;
    try {
      await serviceRequestApi.deleteDocument(selected.uuid, docUuid);
      message.success("Document removed");
      await loadDocuments(selected.uuid);
    } catch {
      message.error("Could not delete document");
    }
  };

  const runPayment = async (paymentType: "visit_charge" | "parts_charge") => {
    if (!selected) return;
    setPayLoading(true);
    try {
      await startRazorpayCheckout(
        selected.uuid,
        paymentType,
        async () => {
          message.success("Payment completed");
          await viewDetail(selected.uuid);
          fetchAll();
        },
        (err) => message.error(err),
      );
    } finally {
      setPayLoading(false);
    }
  };

  const handleCreate = async (values: any) => {
    setSaving(true);
    try {
      const payload = {
        ...values,
        preferred_visit_date: values.preferred_visit_date?.format("YYYY-MM-DD"),
      };
      await serviceRequestApi.create(payload);
      message.success("Service request created");
      setCreateOpen(false);
      form.resetFields();
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed to create request");
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = async (uuid: string) => {
    try {
      await serviceRequestApi.cancel(uuid);
      message.success("Request cancelled");
      fetchAll();
    } catch (err: any) {
      message.error(
        err.response?.data?.message || "Cannot cancel at this stage",
      );
    }
  };

  const handleApproveQuote = async () => {
    if (!selected) return;
    try {
      await serviceRequestApi.approveQuote(selected.uuid);
      message.success("Quote approved");
      viewDetail(selected.uuid);
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    }
  };

  const handleRejectQuote = async (values: { reason: string }) => {
    if (!selected) return;
    try {
      await serviceRequestApi.rejectQuote(selected.uuid, values);
      message.success("Quote rejected");
      setRejectOpen(false);
      setDetailOpen(false);
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    }
  };

  const handleClose = async () => {
    if (!selected) return;
    try {
      await serviceRequestApi.close(selected.uuid);
      message.success("Request closed");
      setDetailOpen(false);
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    }
  };

  const handleReopen = async () => {
    if (!selected) return;
    try {
      await serviceRequestApi.reopen(selected.uuid);
      message.success("Request reopened — now in progress");
      await viewDetail(selected.uuid);
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
    }
  };

  const handleRejectService = async (values: { reason?: string }) => {
    if (!selected) return;
    try {
      await serviceRequestApi.rejectRequest(selected.uuid, values);
      message.success("Request rejected");
      setRejectServiceOpen(false);
      setDetailOpen(false);
      rejectServiceForm.resetFields();
      fetchAll();
    } catch (err: any) {
      message.error(err.response?.data?.message || "Failed");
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
          {["pending", "visit_charge_pending"].includes(record.status) && (
            <Popconfirm
              title="Cancel this request?"
              onConfirm={() => handleCancel(record.uuid)}
            >
              <Button size="small" danger>
                Cancel
              </Button>
            </Popconfirm>
          )}
        </Space>
      ),
    },
  ];

  return (
    <DashboardLayout role="customer">
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          marginBottom: 24,
        }}
      >
        <Title level={3} style={{ margin: 0 }}>
          Service Requests
        </Title>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => setCreateOpen(true)}
        >
          New Request
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={requests}
        rowKey="uuid"
        loading={loading}
      />

      {/* Create Modal */}
      <Modal
        title="New Service Request"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
        width={560}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreate}
          style={{ marginTop: 16 }}
        >
          <Form.Item name="device" label="Device" rules={[{ required: true }]}>
            <Select placeholder="Select your device">
              {devices.map((d) => (
                <Option key={d.uuid} value={d.uuid}>
                  {d.name} - {d.brand}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item
            name="service_type"
            label="Service Type"
            rules={[{ required: true }]}
          >
            <Select placeholder="Select service type">
              <Option value="repair">Repair</Option>
              <Option value="maintenance">Maintenance</Option>
              <Option value="installation">Installation</Option>
              <Option value="other">Other</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="priority"
            label="Priority"
            rules={[{ required: true }]}
          >
            <Select placeholder="Select priority">
              <Option value="low">Low</Option>
              <Option value="medium">Medium</Option>
              <Option value="high">High</Option>
              <Option value="urgent">Urgent</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="issue_description"
            label="Issue Description"
            rules={[{ required: true }]}
          >
            <Input.TextArea
              rows={4}
              placeholder="Describe the issue in detail"
            />
          </Form.Item>
          <Form.Item name="preferred_visit_date" label="Preferred Visit Date">
            <DatePicker
              style={{ width: "100%" }}
              disabledDate={(d) => d && d < dayjs().startOf("day")}
            />
          </Form.Item>
          <Form.Item style={{ textAlign: "right", marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={saving}>
                Submit Request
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
          selected && (
            <Space wrap>
              {selected.status === "visit_charge_pending" &&
                Number(selected.visit_charge) > 0 && (
                  <Button
                    type="primary"
                    loading={payLoading}
                    onClick={() => runPayment("visit_charge")}
                  >
                    Pay visit charge
                  </Button>
                )}
              {selected.status === "quote_approved" &&
                Number(selected.parts_charge) > 0 && (
                  <Button
                    type="primary"
                    loading={payLoading}
                    onClick={() => runPayment("parts_charge")}
                  >
                    Pay parts charge
                  </Button>
                )}
              {selected.status === "closed" && (
                <Button type="primary" onClick={handleReopen}>
                  Reopen request
                </Button>
              )}
              {selected.status !== "closed" &&
                selected.status !== "rejected" && (
                  <Button
                    danger
                    onClick={() => {
                      rejectServiceForm.resetFields();
                      setRejectServiceOpen(true);
                    }}
                  >
                    Reject request
                  </Button>
                )}
              {selected.status === "quote_sent" && (
                <>
                  <Button
                    type="primary"
                    icon={<CheckCircleOutlined />}
                    onClick={handleApproveQuote}
                  >
                    Approve Quote
                  </Button>
                  <Button
                    danger
                    icon={<CloseCircleOutlined />}
                    onClick={() => setRejectOpen(true)}
                  >
                    Reject Quote
                  </Button>
                </>
              )}
              {selected.status === "resolved" && (
                <Button type="primary" onClick={handleClose}>
                  Close Request
                </Button>
              )}
            </Space>
          )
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
              <Descriptions.Item label="Priority">
                <Tag>{selected.priority?.toUpperCase()}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Issue">
                {selected.issue_description}
              </Descriptions.Item>
              <Descriptions.Item label="Visit Date">
                {selected.preferred_visit_date || "Not set"}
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
              {selected.resolution_notes && (
                <Descriptions.Item label="Resolution">
                  {selected.resolution_notes}
                </Descriptions.Item>
              )}
            </Descriptions>

            <Divider orientation="left">Documents</Divider>
            {selected &&
              DOCUMENT_UPLOAD_STATUSES.includes(selected.status) && (
                <Upload
                  showUploadList={false}
                  beforeUpload={async (file) => {
                    const fd = new FormData();
                    fd.append("file", file as File);
                    try {
                      await serviceRequestApi.uploadDocument(selected.uuid, fd);
                      message.success("Document uploaded");
                      await loadDocuments(selected.uuid);
                    } catch (err: unknown) {
                      const ax = err as {
                        response?: { data?: { message?: string } };
                      };
                      message.error(
                        ax.response?.data?.message || "Upload failed",
                      );
                    }
                    return false;
                  }}
                >
                  <Button icon={<UploadOutlined />} style={{ marginBottom: 12 }}>
                    Upload photo / PDF
                  </Button>
                </Upload>
              )}
            <List
              loading={docsLoading}
              locale={{ emptyText: "No documents uploaded" }}
              dataSource={documents}
              style={{ marginBottom: 24 }}
              renderItem={(doc) => (
                <List.Item
                  actions={[
                    <a
                      key="view"
                      href={resolveFileUrl(doc.file)}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View
                    </a>,
                    <Popconfirm
                      key="del"
                      title="Remove this document?"
                      onConfirm={() => handleDeleteDocument(doc.uuid)}
                    >
                      <Button type="link" danger size="small">
                        Delete
                      </Button>
                    </Popconfirm>,
                  ]}
                >
                  <Text>{doc.file_name}</Text>
                  {doc.description ? (
                    <Text type="secondary" style={{ marginLeft: 8 }}>
                      — {doc.description}
                    </Text>
                  ) : null}
                </List.Item>
              )}
            />

            <Title level={5}>Activity Log</Title>
            {(selected.activities?.length ?? 0) > 0 ? (
              <Timeline
                items={selected.activities!.map((a: Activity) => ({
                  children: (
                    <div>
                      <Text strong>{a.user_name}</Text>
                      {a.to_status && (
                        <Tag
                          style={{ marginLeft: 8 }}
                          color={statusColors[a.to_status || ""]}
                        >
                          {(a.to_status || "").replace(/_/g, " ").toUpperCase()}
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

      <Modal
        title="Reject entire service request"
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
              <Button type="primary" danger htmlType="submit">
                Reject request
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Reject Quote Modal */}
      <Modal
        title="Reject Quote"
        open={rejectOpen}
        onCancel={() => setRejectOpen(false)}
        footer={null}
      >
        <Form
          form={rejectForm}
          layout="vertical"
          onFinish={handleRejectQuote}
          style={{ marginTop: 16 }}
        >
          <Form.Item name="reason" label="Reason for rejection">
            <Input.TextArea rows={3} placeholder="Optional reason" />
          </Form.Item>
          <Form.Item style={{ textAlign: "right", marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setRejectOpen(false)}>Cancel</Button>
              <Button type="primary" danger htmlType="submit">
                Reject Quote
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </DashboardLayout>
  );
}
