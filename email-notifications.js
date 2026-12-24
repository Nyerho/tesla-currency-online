export async function requestEmailNotification(user, event, details = {}) {
  try {
    if (!user) return false;
    const token = await user.getIdToken();
    const response = await fetch('/api/notifications', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`
      },
      body: JSON.stringify({ event, details }),
      signal: AbortSignal.timeout(8000)
    });
    if (!response.ok) {
      const body = await response.json().catch(() => ({}));
      console.warn('Email notification was not sent:', body.error || response.status);
      return false;
    }
    return true;
  } catch (error) {
    console.warn('Email notification service unavailable:', error.message || error);
    return false;
  }
}
