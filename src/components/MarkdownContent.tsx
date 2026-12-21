import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

export function MarkdownContent({ content }: { content: string }) {
  return (
    <div className="text-sm sm:text-[15px] leading-relaxed text-[#E9E6F2] space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1.5 [&_ol]:list-decimal [&_ol]:pl-5 [&_ol]:space-y-1.5 [&_strong]:text-[#F5F3FA] [&_strong]:font-semibold [&_h1]:text-lg [&_h1]:font-semibold [&_h1]:text-[#F5F3FA] [&_h2]:text-base [&_h2]:font-semibold [&_h2]:text-[#C8B6FF] [&_h3]:text-sm [&_h3]:font-semibold [&_h3]:text-[#F5F3FA] [&_code]:font-mono [&_code]:text-[13px] [&_code]:bg-[#0D0D0F] [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:rounded [&_p]:leading-relaxed">
      <ReactMarkdown remarkPlugins={[remarkGfm]}>{content}</ReactMarkdown>
    </div>
  );
}
