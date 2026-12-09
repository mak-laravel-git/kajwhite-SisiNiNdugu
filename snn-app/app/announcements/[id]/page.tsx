import ClientPage from "./ClientPage";
import { getAllIds } from "@/lib/staticParams";

export function generateStaticParams() {
  return getAllIds().announcements;
}

export default function Page() {
  return <ClientPage />;
}
