import type { Metadata } from "next";
import { VaultList } from "@/components/vault/VaultList";

export const metadata: Metadata = { title: "Venture Vault", robots: { index: false } };

export default function VaultPage() {
  return <VaultList />;
}
