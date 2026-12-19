import type { Metadata } from "next";
import { VaultProject } from "@/components/vault/VaultProject";

export const metadata: Metadata = { title: "Venture Vault", robots: { index: false } };

export default async function VaultProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <VaultProject id={id} />;
}
