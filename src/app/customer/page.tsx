'use client'
import { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, Typography, List, Tag, Spin } from 'antd'
import { MobileOutlined, ToolOutlined, ClockCircleOutlined, CheckCircleOutlined } from '@ant-design/icons'
import DashboardLayout from '@/components/layouts/DashboardLayout'
import { deviceApi, serviceRequestApi } from '@/lib/api'
import { listFromResponse } from '@/lib/apiResponse'
import { useAuthStore } from '@/store/authStore'

const { Title, Text } = Typography

const statusColors: Record<string, string> = {
  pending: 'orange',
  visit_charge_pending: 'red',
  visit_charge_paid: 'blue',
  assigned: 'cyan',
  in_progress: 'processing',
  quote_sent: 'purple',
  quote_approved: 'geekblue',
  resolved: 'green',
  closed: 'default',
  rejected: 'error',
}

export default function CustomerDashboard() {
  const { user } = useAuthStore()
  const [devices, setDevices] = useState<any[]>([])
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [devRes, reqRes] = await Promise.all([
          deviceApi.list(),
          serviceRequestApi.list(),
        ])
        setDevices(devRes.data.data || [])
        setRequests(listFromResponse(reqRes))
      } catch {}
      finally { setLoading(false) }
    }
    fetchData()
  }, [])

  const activeRequests = requests.filter(r => !['closed', 'rejected'].includes(r.status))

  if (loading) return <DashboardLayout role="customer"><Spin size="large" style={{ display: 'block', margin: '100px auto' }} /></DashboardLayout>

  return (
    <DashboardLayout role="customer">
      <Title level={3}>Welcome back, {user?.first_name}!</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>Here is your service overview</Text>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Total Devices" value={devices.length} prefix={<MobileOutlined />} valueStyle={{ color: '#1677ff' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Total Requests" value={requests.length} prefix={<ToolOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic title="Active Requests" value={activeRequests.length} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card>
            <Statistic
              title="Closed Requests"
              value={requests.filter(r => r.status === 'closed').length}
              prefix={<CheckCircleOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      <Card title="Recent Service Requests">
        <List
          dataSource={requests.slice(0, 5)}
          locale={{ emptyText: 'No service requests yet' }}
          renderItem={(item: any) => (
            <List.Item
              extra={<Tag color={statusColors[item.status] || 'default'}>{item.status.replace(/_/g, ' ').toUpperCase()}</Tag>}
            >
              <List.Item.Meta
                title={`${item.device_name} - ${item.device_brand}`}
                description={`${item.service_type.toUpperCase()} | ${item.preferred_visit_date || 'No visit date'}`}
              />
            </List.Item>
          )}
        />
      </Card>
    </DashboardLayout>
  )
}
