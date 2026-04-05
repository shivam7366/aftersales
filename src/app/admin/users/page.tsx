"use client";

import { useCallback, useEffect, useState } from "react";
import {
  Table,
  Button,
  Card,
  Input,
  Select,
  Space,
  Tag,
  Typography,
  Modal,
  Form,
  message,
} from "antd";
import {
  PlusOutlined,
  SearchOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import DashboardLayout from "@/components/layouts/DashboardLayout";
import { authApi } from "@/lib/api";
import type { AdminUserRow } from "@/lib/types";

const { Title, Text } = Typography;
const { Option } = Select;

const ROLE_FILTER_OPTIONS = [
  { value: "", label: "All roles" },
  { value: "admin", label: "Admin" },
  { value: "customer", label: "Customer" },
  { value: "service_professional", label: "Service professional" },
];

const ROLE_TAG_COLOR: Record<string, string> = {
  admin: "magenta",
  customer: "blue",
  service_professional: "green",
};

export default function AdminUsersPage() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [roleFilter, setRoleFilter] = useState<string>("");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form] = Form.useForm();

  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchInput.trim()), 400);
    return () => clearTimeout(t);
  }, [searchInput]);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: { role?: string; search?: string } = {};
      if (roleFilter) params.role = roleFilter;
      if (debouncedSearch) params.search = debouncedSearch;
      const res = await authApi.adminListUsers(params);
      setUsers(res.data.data || []);
    } catch {
      message.error("Failed to load users");
      setUsers([]);
    } finally {
      setLoading(false);
    }
  }, [roleFilter, debouncedSearch]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const handleCreate = async (values: {
    email: string;
    password: string;
    first_name: string;
    last_name: string;
    phone_number?: string;
    role: "customer" | "service_professional";
  }) => {
    setSaving(true);
    try {
      await authApi.adminCreateUser({
        email: values.email,
        password: values.password,
        first_name: values.first_name,
        last_name: values.last_name,
        role: values.role,
        phone_number: values.phone_number || undefined,
      });
      message.success("User created");
      setCreateOpen(false);
      form.resetFields();
      fetchUsers();
    } catch (err: unknown) {
      const ax = err as { response?: { data?: { error?: unknown; message?: string } } };
      const e = ax.response?.data?.error;
      if (e && typeof e === "object") {
        const parts = Object.entries(e as Record<string, string[]>)
          .map(([k, v]) => `${k}: ${(v as string[]).join(", ")}`)
          .join("; ");
        message.error(parts || ax.response?.data?.message || "Create failed");
      } else {
        message.error(ax.response?.data?.message || "Create failed");
      }
    } finally {
      setSaving(false);
    }
  };

  const columns = [
    {
      title: "Name",
      key: "name",
      render: (_: unknown, r: AdminUserRow) =>
        `${r.first_name} ${r.last_name}`.trim() || "—",
    },
    { title: "Email", dataIndex: "email", key: "email" },
    {
      title: "Phone",
      dataIndex: "phone_number",
      key: "phone_number",
      render: (p: string | null) => p || "—",
    },
    {
      title: "Role",
      dataIndex: "role",
      key: "role",
      render: (role: string | null) =>
        role ? (
          <Tag color={ROLE_TAG_COLOR[role] || "default"}>
            {role.replace(/_/g, " ")}
          </Tag>
        ) : (
          "—"
        ),
    },
    {
      title: "Verified",
      dataIndex: "email_verified",
      key: "email_verified",
      render: (v: boolean) => (v ? <Tag color="success">Yes</Tag> : <Tag>No</Tag>),
    },
  ];

  return (
    <DashboardLayout role="admin">
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 16,
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: 24,
        }}
      >
        <div>
          <Title level={3} style={{ margin: 0 }}>
            User management
          </Title>
          <Text type="secondary">
            View all accounts, filter by role or search, and create customers or
            service professionals.
          </Text>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={() => {
            form.resetFields();
            setCreateOpen(true);
          }}
        >
          Add user
        </Button>
      </div>

      <Card styles={{ body: { paddingBottom: 8 } }}>
        <Space wrap style={{ marginBottom: 16 }}>
          <Input
            allowClear
            placeholder="Search name or email"
            prefix={<SearchOutlined />}
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            style={{ width: 260 }}
          />
          <Select
            value={roleFilter}
            onChange={setRoleFilter}
            style={{ width: 200 }}
            options={ROLE_FILTER_OPTIONS}
          />
          <Button icon={<ReloadOutlined />} onClick={() => fetchUsers()}>
            Refresh
          </Button>
        </Space>

        <Table<AdminUserRow>
          rowKey="uuid"
          columns={columns}
          dataSource={users}
          loading={loading}
          pagination={{ pageSize: 15, showSizeChanger: true }}
          scroll={{ x: true }}
        />
      </Card>

      <Modal
        title="Create user"
        open={createOpen}
        onCancel={() => setCreateOpen(false)}
        footer={null}
        destroyOnClose
        width={480}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleCreate}
          style={{ marginTop: 8 }}
          initialValues={{ role: "customer" }}
        >
          <Form.Item
            name="role"
            label="Role"
            rules={[{ required: true, message: "Select a role" }]}
          >
            <Select placeholder="Role">
              <Option value="customer">Customer</Option>
              <Option value="service_professional">Service professional</Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="first_name"
            label="First name"
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="last_name"
            label="Last name"
            rules={[{ required: true }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="email"
            label="Email"
            rules={[{ required: true, type: "email" }]}
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="phone_number"
            label="Phone (optional)"
          >
            <Input />
          </Form.Item>
          <Form.Item
            name="password"
            label="Password"
            rules={[
              { required: true, message: "Password is required" },
              { min: 8, message: "At least 8 characters" },
            ]}
          >
            <Input.Password />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: "right" }}>
            <Space>
              <Button onClick={() => setCreateOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={saving}>
                Create
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </DashboardLayout>
  );
}
