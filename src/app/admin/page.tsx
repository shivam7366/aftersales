'use client'
import { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, Typography, List, Tag, Spin } from 'antd'
import { ToolOutlined, ClockCircleOutlined, CheckCircleOutlined, TeamOutlined } from '@ant-design/icons'
import DashboardLayout from '@/components/layouts/DashboardLayout'
import { serviceRequestApi } from '@/lib/api'
import { listFromResponse } from '@/lib/apiResponse'
import { useAuthStore } from '@/store/authStore'

const { Title, Text } = Typography

const statusColors: Record<string, string> = {
  pending: 'orange', visit_charge_pending: 'red', assigned: 'cyan',
  in_progress: 'processing', quote_sent: 'purple', resolved: 'green',
  closed: 'default', rejected: 'error',
}

export default function AdminDashboard() {
  const { user } = useAuthStore()
  const [requests, setRequests] = useState<any[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await serviceRequestApi.list()
        setRequests(listFromResponse(res))
      } catch {}
      finally { setLoading(false) }
    }
    fetchData()
  }, [])

  if (loading) return <DashboardLayout role="admin"><Spin size="large" style={{ display: 'block', margin: '100px auto' }} /></DashboardLayout>

  return (
    <DashboardLayout role="admin">
      <Title level={3}>Admin Dashboard</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>Manage all service requests</Text>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={6}>
          <Card><Statistic title="Total Requests" value={requests.length} prefix={<ToolOutlined />} valueStyle={{ color: '#1677ff' }} /></Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card><Statistic title="Pending Assignment" value={requests.filter(r => r.status === 'pending').length} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#fa8c16' }} /></Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card><Statistic title="In Progress" value={requests.filter(r => r.status === 'in_progress').length} prefix={<TeamOutlined />} valueStyle={{ color: '#722ed1' }} /></Card>
        </Col>
        <Col xs={24} sm={12} lg={6}>
          <Card><Statistic title="Resolved" value={requests.filter(r => r.status === 'resolved').length} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} /></Card>
        </Col>
      </Row>

      <Card title="Recent Requests">
        <List
          dataSource={requests.slice(0, 8)}
          locale={{ emptyText: 'No requests' }}
          renderItem={(item: any) => (
            <List.Item extra={<Tag color={statusColors[item.status] || 'default'}>{item.status.replace(/_/g, ' ').toUpperCase()}</Tag>}>
              <List.Item.Meta
                title={`${item.device_name} — ${item.device_brand}`}
                description={`Type: ${item.service_type} | Priority: ${item.priority} | ${item.preferred_visit_date || 'No visit date'}`}
              />
            </List.Item>
          )}
        />
      </Card>
    </DashboardLayout>
  )
}
