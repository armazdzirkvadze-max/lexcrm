import { ThemedTitle } from "@refinedev/antd";
import type { RefineLayoutThemedTitleProps } from "@refinedev/antd";

export const Title = (props: RefineLayoutThemedTitleProps) => (
  <ThemedTitle
    {...props}
    text="LexCRM"
    icon={<img src="/favicon.svg" alt="" width={24} height={24} />}
  />
);
