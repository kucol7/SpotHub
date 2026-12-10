import { ForgotPasswordForm } from "./forgot-password-form";

export const instant = false;

type ForgotPasswordSearchParams = {
  email?: string;
};

export default async function ForgotPasswordPage({
  searchParams,
}: {
  searchParams: Promise<ForgotPasswordSearchParams>;
}) {
  const { email } = await searchParams;

  return (
    <ForgotPasswordForm
      initialEmail={typeof email === "string" ? email : ""}
    />
  );
}
