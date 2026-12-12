import type { SVGProps } from "react";

export const IACOVETTI_APP_NAME = "Iacovetti Workspace";

export function IacovettiMark(props: SVGProps<SVGSVGElement>) {
  return (
    <svg {...props} viewBox="4 4 96 52" xmlns="http://www.w3.org/2000/svg" fill="currentColor">
      <path d="M4 4H18V56H4Z" />
      <path d="M26 4H39L48 36L57 4H69L78 36L87 4H100L85 56H72L63 24L54 56H41Z" />
    </svg>
  );
}
