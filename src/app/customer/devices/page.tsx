'use client'
import { useEffect, useState } from 'react'
import { Table, Button, Modal, Form, Input, DatePicker, Space, Popconfirm, message, Typography, Tag } from 'antd'
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons'
import DashboardLayout from '@/components/layouts/DashboardLayout'
import { deviceApi } from '@/lib/api'
import { Device } from '@/lib/types'
import dayjs from 'dayjs'

const { Title } = Typography

export default function DevicesPage() {
  const [devices, setDevices] = useState<Device[]>([])
  const [loading, setLoading] = useState(true)
  const [modalOpen, setModalOpen] = useState(false)
  const [editDevice, setEditDevice] = useState<Device | null>(null)
  const [saving, setSaving] = useState(false)
  const [form] = Form.useForm()

  const fetchDevices = async () => {
    setLoading(true)
    try {
      const res = await deviceApi.list()
      setDevices(res.data.data || [])
    } catch { message.error('Failed to load devices') }
    finally { setLoading(false) }
  }

  useEffect(() => { fetchDevices() }, [])

  const openAdd = () => {
    setEditDevice(null)
    form.resetFields()
    setModalOpen(true)
  }

  const openEdit = (device: Device) => {
    setEditDevice(device)
    form.setFieldsValue({ ...device, purchase_date: dayjs(device.purchase_date) })
    setModalOpen(true)
  }

  const handleSave = async (values: any) => {
    setSaving(true)
    try {
      const payload = { ...values, purchase_date: values.purchase_date.format('YYYY-MM-DD') }
      if (editDevice) {
        await deviceApi.update(editDevice.uuid, payload)
        message.success('Device updated successfully')
      } else {
        await deviceApi.create(payload)
        message.success('Device registered successfully')
      }
      setModalOpen(false)
      fetchDevices()
    } catch (err: any) {
      const errors = err.response?.data?.errors
      if (errors) message.error(Object.values(errors).flat().join(', ') as string)
      else message.error('Failed to save device')
    } finally { setSaving(false) }
  }

  const handleDelete = async (uuid: string) => {
    try {
      await deviceApi.delete(uuid)
      message.success('Device deleted')
      fetchDevices()
    } catch { message.error('Failed to delete device') }
  }

  const columns = [
    { title: 'Name', dataIndex: 'name', key: 'name' },
    { title: 'Brand', dataIndex: 'brand', key: 'brand' },
    { title: 'Model', dataIndex: 'model_number', key: 'model_number' },
    { title: 'Serial Number', dataIndex: 'serial_number', key: 'serial_number' },
    { title: 'Purchase Date', dataIndex: 'purchase_date', key: 'purchase_date' },
    {
      title: 'Actions',
      key: 'actions',
      render: (_: any, record: Device) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEdit(record)}>Edit</Button>
          <Popconfirm title="Delete this device?" onConfirm={() => handleDelete(record.uuid)} okText="Yes" cancelText="No">
            <Button size="small" danger icon={<DeleteOutlined />}>Delete</Button>
          </Popconfirm>
        </Space>
      ),
    },
  ]

  return (
    <DashboardLayout role="customer">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
        <Title level={3} style={{ margin: 0 }}>My Devices</Title>
        <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>Add Device</Button>
      </div>

      <Table columns={columns} dataSource={devices} rowKey="uuid" loading={loading} />

      <Modal
        title={editDevice ? 'Edit Device' : 'Add New Device'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
      >
        <Form form={form} layout="vertical" onFinish={handleSave} style={{ marginTop: 16 }}>
          <Form.Item name="name" label="Device Name" rules={[{ required: true }]}>
            <Input placeholder="e.g. Samsung TV" />
          </Form.Item>
          <Form.Item name="brand" label="Brand" rules={[{ required: true }]}>
            <Input placeholder="e.g. Samsung" />
          </Form.Item>
          <Form.Item name="model_number" label="Model Number" rules={[{ required: true }]}>
            <Input placeholder="e.g. UA55TU8000" />
          </Form.Item>
          <Form.Item name="serial_number" label="Serial Number" rules={[{ required: true }]}>
            <Input placeholder="Unique serial number" />
          </Form.Item>
          <Form.Item name="purchase_date" label="Purchase Date" rules={[{ required: true }]}>
            <DatePicker style={{ width: '100%' }} disabledDate={(d) => d && d > dayjs()} />
          </Form.Item>
          <Form.Item name="description" label="Description">
            <Input.TextArea rows={3} placeholder="Optional notes about the device" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setModalOpen(false)}>Cancel</Button>
              <Button type="primary" htmlType="submit" loading={saving}>
                {editDevice ? 'Update' : 'Add Device'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </DashboardLayout>
  )
}
