'use client'
import { useEffect, useState } from 'react'
import { Row, Col, Card, Statistic, Typography, List, Tag, Spin } from 'antd'
import { ToolOutlined, ClockCircleOutlined, CheckCircleOutlined } from '@ant-design/icons'
import DashboardLayout from '@/components/layouts/DashboardLayout'
import { serviceRequestApi } from '@/lib/api'
import { listFromResponse } from '@/lib/apiResponse'
import { useAuthStore } from '@/store/authStore'

const { Title, Text } = Typography

const statusColors: Record<string, string> = {
  assigned: 'cyan', in_progress: 'processing', quote_sent: 'purple',
  quote_approved: 'geekblue', resolved: 'green', closed: 'default',
}

export default function ProfessionalDashboard() {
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

  if (loading) return <DashboardLayout role="professional"><Spin size="large" style={{ display: 'block', margin: '100px auto' }} /></DashboardLayout>

  return (
    <DashboardLayout role="professional">
      <Title level={3}>Welcome, {user?.first_name}!</Title>
      <Text type="secondary" style={{ display: 'block', marginBottom: 24 }}>Your assigned service requests</Text>

      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col xs={24} sm={12} lg={8}>
          <Card><Statistic title="Total Assigned" value={requests.length} prefix={<ToolOutlined />} valueStyle={{ color: '#1677ff' }} /></Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card><Statistic title="In Progress" value={requests.filter(r => r.status === 'in_progress').length} prefix={<ClockCircleOutlined />} valueStyle={{ color: '#fa8c16' }} /></Card>
        </Col>
        <Col xs={24} sm={12} lg={8}>
          <Card><Statistic title="Resolved" value={requests.filter(r => r.status === 'resolved').length} prefix={<CheckCircleOutlined />} valueStyle={{ color: '#52c41a' }} /></Card>
        </Col>
      </Row>

      <Card title="Recent Assignments">
        <List
          dataSource={requests.slice(0, 6)}
          locale={{ emptyText: 'No assignments yet' }}
          renderItem={(item: any) => (
            <List.Item extra={<Tag color={statusColors[item.status] || 'default'}>{item.status.replace(/_/g, ' ').toUpperCase()}</Tag>}>
              <List.Item.Meta
                title={`${item.device_name} — ${item.device_brand}`}
                description={`Type: ${item.service_type} | Visit: ${item.preferred_visit_date || 'Not set'}`}
              />
            </List.Item>
          )}
        />
      </Card>
    </DashboardLayout>
  )
}
