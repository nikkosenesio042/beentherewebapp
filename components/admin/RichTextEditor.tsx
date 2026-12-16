"use client";

import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

type Props = { value: string; onChange: (html: string) => void; label?: string };

const tool = (on: boolean) =>
  `h-8 rounded-full px-3 text-body-small ${on ? "bg-green-500 text-white" : "bg-neutral-50 text-neutral-800"}`;

/** Description editor: bold, italic, lists and links only (the server sanitizes again). */
export function RichTextEditor({ value, onChange, label = "Description" }: Props) {
  const editor = useEditor({
    immediatelyRender: false,
    content: value,
    extensions: [
      StarterKit.configure({
        heading: false, blockquote: false, code: false, codeBlock: false, horizontalRule: false, strike: false, underline: false,
        link: { openOnClick: false, autolink: true },
      }),
    ],
    editorProps: { attributes: { "aria-label": label, class: "min-h-32 rounded-2xl bg-neutral-50 p-4 text-body text-neutral-800 outline-none focus-visible:ring-2 focus-visible:ring-orange-500 [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-5 [&_ol]:pl-5 [&_a]:text-green-500 [&_a]:underline" } },
    onUpdate: ({ editor: e }) => onChange(e.isEmpty ? "" : e.getHTML()),
  });
  if (!editor) return <div className="min-h-40 rounded-2xl bg-neutral-50" />;

  const setLink = () => {
    const previous = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("Link address (https://…)", previous ?? "https://");
    if (url === null) return;
    if (url.trim() === "") editor.chain().focus().extendMarkRange("link").unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap gap-2" role="toolbar" aria-label="Formatting">
        <button type="button" className={tool(editor.isActive("bold"))} aria-pressed={editor.isActive("bold")} onClick={() => editor.chain().focus().toggleBold().run()}>Bold</button>
        <button type="button" className={tool(editor.isActive("italic"))} aria-pressed={editor.isActive("italic")} onClick={() => editor.chain().focus().toggleItalic().run()}>Italic</button>
        <button type="button" className={tool(editor.isActive("bulletList"))} aria-pressed={editor.isActive("bulletList")} onClick={() => editor.chain().focus().toggleBulletList().run()}>Bullets</button>
        <button type="button" className={tool(editor.isActive("orderedList"))} aria-pressed={editor.isActive("orderedList")} onClick={() => editor.chain().focus().toggleOrderedList().run()}>Numbers</button>
        <button type="button" className={tool(editor.isActive("link"))} aria-pressed={editor.isActive("link")} onClick={setLink}>Link</button>
      </div>
      <EditorContent editor={editor} />
    </div>
  );
}
