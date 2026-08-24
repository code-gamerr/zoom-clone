import { redirect } from "next/navigation";

/** Alias: catalog waffle used /products/chat; Zoom CMS path is team-chat. */
export default function Page() {
  redirect("/products/team-chat");
}
