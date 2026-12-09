// Shared greeting — one place that decides "Good Morning / Afternoon /
// Evening" so the Navbar and the dashboard can never disagree.
//
// The hour is taken in Asia/Kolkata, not from the browser's local clock:
// the old `new Date().getHours()` is the *browser's* timezone, so a
// cloud/headless browser running in UTC greeted the user with
// "Good Morning" at 12:17 IST. The app is India-focused and has no
// timezone setting, so IST is the user's local time.
export function getGreeting(date = new Date()) {
  const hour = Number(
    new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Kolkata',
      hour: 'numeric',
      hour12: false,
    }).format(date)
  ) % 24
  if (hour < 12) return 'Good Morning'
  if (hour < 17) return 'Good Afternoon'
  return 'Good Evening'
}
