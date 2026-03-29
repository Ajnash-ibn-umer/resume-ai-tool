const fs = require('fs');
const doc = JSON.parse(fs.readFileSync('../resume_raw.json', 'utf8'));

const extractBlockText = (elements) => {
    let text = '';
    for (const el of elements || []) {
        if (el.paragraph) {
            text += el.paragraph.elements?.map(e => e.textRun ? (e.textRun.content || '') : '').join('') || '';
        }
    }
    return text;
};

const blocks = [];
const processElements = (elements) => {
    for (const el of elements || []) {
        if (el.paragraph) {
            blocks.push({
                text: extractBlockText([el]),
                startIndex: el.startIndex ?? 0, // start of paragraph
                endIndex: (el.endIndex ?? 0) - 1, // end of paragraph, excluding newline
            });
        } else if (el.table) {
            for (const row of el.table.tableRows ?? []) {
                for (const cell of row.tableCells ?? []) {
                    const contentElements = cell.content || [];
                    if (contentElements.length > 0) {
                        blocks.push({
                            text: extractBlockText(contentElements),
                            // Safe editable bounds inside a cell:
                            startIndex: contentElements[0].startIndex ?? 0,
                            endIndex: (contentElements[contentElements.length-1].endIndex ?? 1) - 1,
                        });
                    }
                }
            }
        }
    }
};

processElements(doc.body?.content ?? []);
const sectionHeaders = ['PROFILE', 'SKILLS', 'PROFESSIONAL EXPERIENCE', 'RELEVANT WORKS', 'OPENSOURCE', 'EDUCATION', 'EDUCATIONAL EXPERIENCE'];

const sectionRanges = [];
let pendingHeader = null;

for (const block of blocks) {
    const text = block.text;
    const upperText = text.trim().toUpperCase();

    if (pendingHeader) {
        if (upperText.length > 0) {
            sectionRanges.push({
                title: pendingHeader,
                startIndex: block.startIndex,
                endIndex: block.endIndex,
            });
            pendingHeader = null;
        }
        continue;
    }

    const matchedHeader = sectionHeaders.find(h => upperText.startsWith(h));
    if (matchedHeader) {
         if (upperText.length <= matchedHeader.length + 15) {
             pendingHeader = matchedHeader;
         } else {
             const headerIdx = text.toUpperCase().indexOf(matchedHeader) + matchedHeader.length;
             const lineBreakIdx = text.indexOf('\n', headerIdx);
             const contentStartOffset = lineBreakIdx !== -1 ? lineBreakIdx + 1 : headerIdx;
             
             sectionRanges.push({
                 title: matchedHeader,
                 startIndex: block.startIndex + contentStartOffset,
                 endIndex: block.endIndex,
             });
         }
    }
}
console.log(JSON.stringify(sectionRanges, null, 2));
