import type { SVGProps } from "react";

import { IacovettiMark } from "../iacovetti/brand";

// iacovetti: the fork ships its own mark in place of the T3 wordmark (TRADEMARK.md).
export function T3Wordmark(props: SVGProps<SVGSVGElement>) {
  return <IacovettiMark {...props} />;
}
