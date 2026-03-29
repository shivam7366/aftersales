'use client'
import { useState, Suspense } from 'react'
import { Form, Input, Button, Card, Typography, Alert, Space } from 'antd'
import { useRouter, useSearchParams } from 'next/navigation'
import { authApi } from '@/lib/api'

const { Title, Text } = Typography

function VerifyOTPContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get('email') || ''
  const [loading, setLoading] = useState(false)
  const [resendLoading, setResendLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const onFinish = async (values: { otp: string }) => {
    setLoading(true)
    setError('')
    try {
      await authApi.verifyOtp({ email, otp: values.otp })
      router.push('/auth/login')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Invalid OTP. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const resendOtp = async () => {
    setResendLoading(true)
    setError('')
    try {
      await authApi.resendOtp({ email })
      setSuccess('New OTP sent to your email.')
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to resend OTP.')
    } finally {
      setResendLoading(false)
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)' }}>
      <Card style={{ width: 420, borderRadius: 16, boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <Title level={2} style={{ margin: 0, color: '#1677ff' }}>Verify Email</Title>
          <Text type="secondary">Enter the 6-digit OTP sent to</Text>
          <br />
          <Text strong>{email}</Text>
        </div>

        {error && <Alert message={error} type="error" showIcon style={{ marginBottom: 16 }} />}
        {success && <Alert message={success} type="success" showIcon style={{ marginBottom: 16 }} />}

        <Form layout="vertical" onFinish={onFinish} size="large">
          <Form.Item
            name="otp"
            rules={[
              { required: true, message: 'Enter the OTP' },
              { len: 6, message: 'OTP must be 6 digits' },
              { pattern: /^\d+$/, message: 'OTP must be numeric' },
            ]}
          >
            <Input placeholder="Enter 6-digit OTP" maxLength={6} style={{ textAlign: 'center', letterSpacing: 8, fontSize: 20 }} />
          </Form.Item>

          <Form.Item>
            <Space direction="vertical" style={{ width: '100%' }}>
              <Button type="primary" htmlType="submit" block loading={loading}>
                Verify OTP
              </Button>
              <Button block loading={resendLoading} onClick={resendOtp}>
                Resend OTP
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Card>
    </div>
  )
}

export default function VerifyOTPPage() {
  return (
    <Suspense>
      <VerifyOTPContent />
    </Suspense>
  )
}
