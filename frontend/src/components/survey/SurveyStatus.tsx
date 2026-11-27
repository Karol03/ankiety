export default function SurveyStatus({ message }: { message: string }) {
  return <p className="status message" role="status">{message}</p>;
}
