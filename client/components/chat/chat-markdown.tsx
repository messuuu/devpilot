"use client";

type ChatMarkdownProps = {
  content: string;
};

export function ChatMarkdown({ content }: ChatMarkdownProps) {
  return <div className="chat-markdown">{content}</div>;
}
