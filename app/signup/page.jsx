// Auth alias (mobile audit 18 Dec 2026): the sign-in/up form lives on '/'.
// These common URLs used to 404 inside the signed-in shell.
import { redirect } from 'next/navigation'

export default function AuthAliasPage() {
  redirect('/')
}
