export type Cell = string | number | null | undefined;

/**
 * Bảng ẩn chỉ để nút "Xuất Excel" ở layout đọc (mỗi bảng = 1 sheet). Giao diện trang giữ nguyên.
 * Số ghi data-t="n" để Excel nhận là số thật, cộng/lọc được.
 */
export function ExportTable({ sheet, head, rows, file }: { sheet: string; head: string[]; rows: Cell[][]; file?: string }) {
  return (
    <table data-sheet={sheet} data-file={file} hidden>
      <thead>
        <tr>
          {head.map((h, i) => (
            <th key={i}>{h}</th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            {r.map((c, j) =>
              typeof c === "number" ? (
                <td key={j} data-t="n" data-v={c}>
                  {c}
                </td>
              ) : (
                <td key={j}>{c ?? ""}</td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
