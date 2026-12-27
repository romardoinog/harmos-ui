import { type ComponentDoc } from "../../types/docs.types";

export default {
  slug: "attachment",
  title: "Attachment",
  group: "Chat",
  summary:
    "A card for one file in a chat or a form. It shows the name, a picture or an icon, and the state of the upload. It does not upload the file itself.",
  api: ["Attachment", "AttachmentGroup"],
  examples: [
    {
      file: "IconAndPicture",
      title: "Icon and picture",
      text: "`icon` shows the type of the file. `image` shows a small preview in place of the icon.",
    },
    {
      file: "States",
      title: "States",
      text: '`uploading` shows how much of the upload is complete, and `processing` shows a progress bar without a value. With `error`, write the reason in `description`. A screen reader says `errorLabel` before the title. The default is "Error".',
    },
    {
      file: "Sizes",
      title: "Sizes",
      text: "There are three sizes. `medium` is the default.",
    },
    {
      file: "PictureRow",
      title: "Row of files",
      text: 'An `AttachmentGroup` is a row that scrolls horizontally. `orientation="vertical"` puts a larger picture above the name.',
    },
    {
      file: "Pressable",
      title: "Open a file",
      text: "With `onClick`, the whole card is a button. With `href`, it is a link. The buttons in `actions` continue to work separately.",
    },
    {
      file: "UploadList",
      title: "List of uploads",
      text: "`onRemove` adds a button that removes the file. Put the name of the file into `removeLabel`, so that each button has its own name.",
    },
  ],
} satisfies ComponentDoc;
