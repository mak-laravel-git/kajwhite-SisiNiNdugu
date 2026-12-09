import ClientPage from "./ClientPage";
import { getAllIds } from "@/lib/staticParams";

export function generateStaticParams() {
  return getAllIds().joiningFees;
}

export default function Page() {
  return <ClientPage />;
}
