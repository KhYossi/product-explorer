import React from 'react';

export const RichTextStyles: React.FC = () => (
  <style>{`
    .table-container {
      scrollbar-width: auto;
      scrollbar-color: rgb(156 163 175) transparent;
    }
    .table-container::-webkit-scrollbar {
      width: 12px;
      height: 12px;
    }
    .table-container::-webkit-scrollbar-track {
      background: rgb(243 244 246);
      border-radius: 6px;
    }
    .table-container::-webkit-scrollbar-thumb {
      background: rgb(156 163 175);
      border-radius: 6px;
      border: 2px solid rgb(243 244 246);
    }
    .table-container::-webkit-scrollbar-thumb:hover {
      background: rgb(107 114 128);
    }
    .table-container::-webkit-scrollbar-corner {
      background: rgb(243 244 246);
    }
    .rich-text-content {
      font-size: 14px;
      line-height: 1.5;
    }
    .rich-text-content h1, .rich-text-content h2, .rich-text-content h3,
    .rich-text-content h4, .rich-text-content h5, .rich-text-content h6 {
      font-weight: bold;
      margin: 0.5em 0 0.25em 0;
    }
    .rich-text-content h1 { font-size: 1.5em; }
    .rich-text-content h2 { font-size: 1.3em; }
    .rich-text-content h3 { font-size: 1.1em; }
    .rich-text-content h4 { font-size: 1em; }
    .rich-text-content h5 { font-size: 0.9em; }
    .rich-text-content h6 { font-size: 0.85em; }
    .rich-text-content p {
      margin: 0.5em 0;
    }
    .rich-text-content ul, .rich-text-content ol {
      margin: 0.5em 0;
      padding-left: 1.5em;
    }
    .rich-text-content li {
      margin: 0.25em 0;
      display: list-item;
    }
    .rich-text-content ul li {
      list-style-type: disc;
    }
    .rich-text-content ol li {
      list-style-type: decimal;
    }
    .rich-text-content ul ul li {
      list-style-type: circle;
    }
    .rich-text-content ul ul ul li {
      list-style-type: square;
    }
    .rich-text-content ol ol li {
      list-style-type: lower-alpha;
    }
    .rich-text-content ol ol ol li {
      list-style-type: lower-roman;
    }
    .rich-text-content strong, .rich-text-content b {
      font-weight: bold;
    }
    .rich-text-content em, .rich-text-content i {
      font-style: italic;
    }
    .rich-text-content a {
      color: #2563eb;
      text-decoration: underline;
    }
    .rich-text-content a:hover {
      color: #1d4ed8;
    }
    .rich-text-content blockquote {
      border-left: 4px solid #e5e7eb;
      padding-left: 1em;
      margin: 0.5em 0;
      font-style: italic;
    }
    .rich-text-content code {
      background-color: #f3f4f6;
      padding: 0.125em 0.25em;
      border-radius: 0.25em;
      font-family: ui-monospace, SFMono-Regular, 'SF Mono', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 0.875em;
    }
    .rich-text-content pre {
      background-color: #f3f4f6;
      padding: 0.75em;
      border-radius: 0.375em;
      overflow-x: auto;
      margin: 0.5em 0;
    }
    .rich-text-content pre code {
      background-color: transparent;
      padding: 0;
    }
    .rich-text-content dl {
      margin: 0.5em 0;
    }
    .rich-text-content dt {
      font-weight: bold;
      margin: 0.5em 0 0.25em 0;
    }
    .rich-text-content dd {
      margin: 0 0 0.5em 1.5em;
    }
    .rich-text-content table {
      border-collapse: collapse;
      width: 100%;
      margin: 0.5em 0;
    }
    .rich-text-content th, .rich-text-content td {
      border: 1px solid #d1d5db;
      padding: 0.375em 0.75em;
      text-align: left;
    }
    .rich-text-content th {
      background-color: #f9fafb;
      font-weight: bold;
    }
    .rich-text-content hr {
      border: none;
      border-top: 1px solid #e5e7eb;
      margin: 1em 0;
    }
    .rich-text-content sub {
      font-size: 0.75em;
      vertical-align: sub;
    }
    .rich-text-content sup {
      font-size: 0.75em;
      vertical-align: super;
    }
    .rich-text-content small {
      font-size: 0.875em;
    }
    .rich-text-content mark {
      background-color: #fef3c7;
      padding: 0.125em;
    }
    .rich-text-content u {
      text-decoration: underline;
    }
    .rich-text-content s {
      text-decoration: line-through;
    }
    .rich-text-content kbd {
      background-color: #374151;
      color: white;
      padding: 0.125em 0.25em;
      border-radius: 0.25em;
      font-family: ui-monospace, SFMono-Regular, 'SF Mono', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 0.875em;
    }
    .rich-text-content samp {
      background-color: #f3f4f6;
      padding: 0.125em 0.25em;
      border-radius: 0.25em;
      font-family: ui-monospace, SFMono-Regular, 'SF Mono', Consolas, 'Liberation Mono', Menlo, monospace;
      font-size: 0.875em;
    }
  `}</style>
);
