'use client'
import { useState, useEffect } from 'react'
import { Layout, Menu, Avatar, Dropdown, Typography, Button, theme } from 'antd'
import {
  DashboardOutlined,
  MobileOutlined,
  ToolOutlined,
  TeamOutlined,
  UserOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
} from '@ant-design/icons'
import { useRouter, usePathname } from 'next/navigation'
import { useAuthStore } from '@/store/authStore'

const { Header, Sider, Content } = Layout
const { Text } = Typography

const customerMenuItems = [
  { key: '/customer', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/customer/devices', icon: <MobileOutlined />, label: 'My Devices' },
  { key: '/customer/service-requests', icon: <ToolOutlined />, label: 'Service Requests' },
]

const adminMenuItems = [
  { key: '/admin', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/admin/service-requests', icon: <ToolOutlined />, label: 'Service Requests' },
  { key: '/admin/users', icon: <TeamOutlined />, label: 'User management' },
]

const professionalMenuItems = [
  { key: '/professional', icon: <DashboardOutlined />, label: 'Dashboard' },
  { key: '/professional/service-requests', icon: <ToolOutlined />, label: 'Assigned Requests' },
]

interface DashboardLayoutProps {
  children: React.ReactNode
  role: 'customer' | 'admin' | 'professional'
}

export default function DashboardLayout({ children, role }: DashboardLayoutProps) {
  const router = useRouter()
  const pathname = usePathname()
  const { user, clearAuth, loadFromCookies, isAuthenticated } = useAuthStore()
  const [collapsed, setCollapsed] = useState(false)
  const { token } = theme.useToken()

  useEffect(() => {
    loadFromCookies()
  }, [])

  useEffect(() => {
    if (!isAuthenticated) router.replace('/auth/login')
  }, [isAuthenticated])

  const menuItems =
    role === 'admin' ? adminMenuItems :
    role === 'professional' ? professionalMenuItems :
    customerMenuItems

  const handleLogout = () => {
    clearAuth()
    router.push('/auth/login')
  }

  const userMenu = {
    items: [
      {
        key: 'logout',
        icon: <LogoutOutlined />,
        label: 'Logout',
        onClick: handleLogout,
        danger: true,
      },
    ],
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        style={{ background: token.colorBgContainer, borderRight: `1px solid ${token.colorBorderSecondary}` }}
      >
        <div style={{ padding: collapsed ? '16px 8px' : '16px 24px', borderBottom: `1px solid ${token.colorBorderSecondary}` }}>
          <Text strong style={{ fontSize: collapsed ? 12 : 18, color: token.colorPrimary, whiteSpace: 'nowrap', overflow: 'hidden' }}>
            {collapsed ? 'AS' : 'AfterSales'}
          </Text>
        </div>
        <Menu
          mode="inline"
          selectedKeys={[pathname]}
          items={menuItems}
          onClick={({ key }) => router.push(key)}
          style={{ border: 'none', marginTop: 8 }}
        />
      </Sider>

      <Layout>
        <Header style={{
          padding: '0 24px',
          background: token.colorBgContainer,
          borderBottom: `1px solid ${token.colorBorderSecondary}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}>
          <Button
            type="text"
            icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => setCollapsed(!collapsed)}
          />

          <Dropdown menu={userMenu} placement="bottomRight">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer' }}>
              <Avatar icon={<UserOutlined />} style={{ background: token.colorPrimary }} />
              {user && (
                <div style={{ lineHeight: 1.2 }}>
                  <Text strong style={{ display: 'block', fontSize: 13 }}>
                    {user.first_name} {user.last_name}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 11, textTransform: 'capitalize' }}>
                    {user.role.replace('_', ' ')}
                  </Text>
                </div>
              )}
            </div>
          </Dropdown>
        </Header>

        <Content style={{ margin: 24, padding: 24, background: token.colorBgContainer, borderRadius: token.borderRadius, minHeight: 280 }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  )
}
