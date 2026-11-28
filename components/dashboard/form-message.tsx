export function FormMessage({
  error,
  ok,
  okText = "Saved.",
}: {
  error?: string;
  ok?: boolean;
  okText?: string;
}) {
  if (error) {
    return (
      <p role="alert" className="text-sm text-red-600">
        {error}
      </p>
    );
  }
  return ok ? (
    <p role="status" className="text-sm text-green-700">
      {okText}
    </p>
  ) : null;
}
