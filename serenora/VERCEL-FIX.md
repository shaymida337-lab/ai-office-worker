# כשלי Vercel: אבחון ותיקון

**תאריך:** 2026-12-03

## האבחון

- בכל commit בענף הזה מופיעות שתי בדיקות: "Vercel – ai-office-worker-backend" ו-"Vercel – ai-office-worker-backend-534r". **שתיהן נכשלות.**
- אלה **שני פרויקטים קיימים של ה-backend של AI Office Worker** ב-Vercel. הם מחוברים לכל המאגר ובונים כל ענף שנדחף אליו.
- אותו כשל מופיע גם בענפים אחרים, שאין בהם שום קוד של NYIKARA (למשל `claude/relunavi-viral-growth-pkxrd2` ו-`claude/business-client-finder-m7qpap`). **הכשל לא נגרם על ידי NYIKARA.**
- ה-backend בנוי ל-Render (render.yaml, esbuild, Prisma, worker). ב-Vercel הוא נכשל, כנראה בגלל משתני סביבה או Prisma שחסרים שם.
- את יומני הבנייה אי אפשר לראות בלי גישה לחשבון Vercel, ולכן הסיבה המדויקת לא אומתה.
- ב-`main` אין סטטוסים של Vercel.

## מה תוקן במאגר

1. **`/vercel.json` (שורש המאגר):** מכבה פריסות Vercel רק לענפים `claude/serenora-*`, באמצעות `git.deploymentEnabled`.
   - לא נוגעים ב-build, ב-backend או בענף main. גם אם הקובץ ימוזג, ההשפעה היחידה היא שענפי NYIKARA לא ייפרסו לפרויקטי ה-backend.
   - **מגבלה:** אם בפרויקטי ה-backend מוגדר Root Directory=`backend`, Vercel קורא את `backend/vercel.json` ולא את הקובץ בשורש. במקרה כזה צריך את התיקון בדשבורד (סעיף 3). בכוונה לא שיניתי קבצים בתיקיית ה-backend, כי היא פרויקט אחר.
2. **`serenora/09-Website/vercel.json`:** תצורה מוכנה לפרויקט Vercel **נפרד** של NYIKARA.
   - `node build.js --preview` → `dist`
   - אותן כותרות אבטחה כמו ב-`_headers`
   - כותרת `X-Robots-Tag: noindex` כל עוד מדובר בתצוגה מקדימה

## מה נשאר בדשבורד של Vercel (דורש את החשבון שלך, ללא עלות)

3. ב-**שני** פרויקטי ה-backend: Settings → Git → **Ignored Build Step**. לבחור "Only build production" או להוסיף את הפקודה:
   `if [ "$VERCEL_GIT_COMMIT_REF" != "main" ]; then exit 0; else exit 1; fi`
   הפעולה הזו עוצרת את הכשלים בכל ענפי ה-Claude, לא רק בענף הזה.
4. כדאי לבדוק אם בכלל צריך שני פרויקטי backend ב-Vercel, כי הפריסה בפועל היא ב-Render. אם לא צריך, אפשר לנתק אותם מהמאגר (Settings → Git → Disconnect).
5. אם רוצים תצוגה מקדימה של NYIKARA ב-Vercel:
   - New Project → אותו מאגר → Root Directory=`serenora/09-Website`
   - להפעיל את "Include files outside root directory", כי ה-build קורא מ-`05-Pricing`
   - בלי משתני סביבה
   - **הפעולה הזו פותחת פרויקט חדש ולכן דורשת את אישורך.** לא ביצעתי אותה.

## אימות (בוצע)

| commit | סטטוסים של Vercel |
|---|---|
| `cd433a5` (לפני התיקון) | 2 × failure: ai-office-worker-backend ו-backend-534r |
| `7c6dcf4` (אחרי התיקון) | **0 סטטוסים** (total_count=0, נבדק כ-15 דקות אחרי ה-push) |

**המסקנה:** הקובץ שבשורש מכבה את הפריסות של ענף NYIKARA, ולכן אין צורך בסעיף 3 בשביל הענף הזה. סעיף 3 עדיין מומלץ כדי לעצור את אותם כשלים בענפים האחרים.

## איך לוודא שזה עובד

אחרי ה-push הבא בענף הזה, הסטטוסים של "Vercel – ai-office-worker-backend*" אמורים להיעלם או להופיע כ-skipped. אם הם עדיין מופיעים כ-failure, נדרש סעיף 3.
