# 透過 GitHub 部署到 Vercel

本指南適用於 `hychen39/webapp-conversation` 的 PL/SQL 除錯學習助教。Vercel 會部署 Next.js 網頁與 `/api/*` 路由。瀏覽器呼叫這些路由，再由伺服器帶著 API Key 呼叫既有的 Dify 聊天應用。 [Vercel 的 Next.js 部署文件](https://vercel.com/docs/frameworks/full-stack/nextjs)

## 1. 準備部署版本

### 設定伺服器端的 Dify API Key

依 [.env.example](.env.example) 設定 `.env.local`，金鑰使用 `DIFY_API_KEY`。由 [app/api/utils/common.ts](app/api/utils/common.ts) 讀取金鑰並建立 `ChatClient`。如果既有的 `.env.local` 使用 `NEXT_PUBLIC_APP_KEY`，請將名稱改成 `DIFY_API_KEY`。Next.js 會把前端使用的 `NEXT_PUBLIC_` 變數編進瀏覽器的 JavaScript。 [Next.js 環境變數文件](https://nextjs.org/docs/app/guides/environment-variables) · [Dify API 指南](https://docs.dify.ai/en/api-reference/guides/get-started)

如果先前已將含有 `NEXT_PUBLIC_APP_KEY` 的版本發布到公開網址，請在 Dify 撤銷舊金鑰，並以新金鑰重新部署。若此助教只供課堂使用，發布前也請確認部署網址的存取權限符合預期。 [Vercel Deployment Protection](https://vercel.com/docs/deployment-protection)

### 更新依賴並推送到 GitHub

[pnpm-lock.yaml](pnpm-lock.yaml) 鎖定 Next.js `15.5.29`，包含從 `15.5.9` 升級後的安全修補。推送前確認 `package.json` 與 `pnpm-lock.yaml` 都已提交。 [Vercel 安全公告](https://vercel.com/changelog/next-js-may-2026-security-release) · [Next.js 15.5.29 發行說明](https://github.com/vercel/next.js/releases/tag/v15.5.29)

確認 `.env.local` 已填妥後，可用 `pnpm build` 檢查正式建置。提交準備好的修改，再推送 `main`。本機 commit `1eef7f9` 包含雙欄除錯介面，請確認它也已推送。

```bash
git status -sb
git push origin main
```

## 2. 在 Vercel 匯入專案

1. 登入 [Vercel](https://vercel.com/new)，選擇 **Add New → Project**，匯入 `hychen39/webapp-conversation`。若清單中沒有這個 repo，到 GitHub 的 Vercel App 設定授權存取該 repo，再回到 Vercel 匯入。 [Vercel for GitHub](https://vercel.com/docs/git/vercel-for-github)
2. 在匯入畫面確認以下設定。 [建置設定](https://vercel.com/docs/builds/configure-a-build) · [套件管理器辨識](https://vercel.com/docs/package-managers) · [Production Branch](https://vercel.com/docs/git#production-branch)

   | 設定 | 值 |
   | --- | --- |
   | Framework Preset | `Next.js` |
   | Root Directory | 儲存庫根目錄 `.`，與 `package.json` 同層 |
   | Install Command | 使用預設值，由 `pnpm-lock.yaml` 自動辨識 |
   | Build Command | 使用預設值，執行專案的 `build` script（`next build`） |
   | Output Directory | 使用預設值 |
   | Production Branch | `main` |

3. 在 **Environment Variables** 加入以下變數並套用到 **Production**。如果也要在 PR 的 Preview 網址測試聊天，為 **Preview** 設定可用的值。 [Vercel 環境變數](https://vercel.com/docs/environment-variables)

   | 變數 | 值 |
   | --- | --- |
   | `NEXT_PUBLIC_APP_ID` | Dify 應用詳情網址中 `/app/` 後面的 App ID |
   | `NEXT_PUBLIC_API_URL` | Dify Cloud 填 `https://api.dify.ai/v1`。自架填 Vercel 可連線的 API Base URL，包含 `/v1` |
   | `DIFY_API_KEY` | 從同一個 Dify 應用的 **API Access** 取得的伺服器端 API Key |

4. 按 **Deploy**。部署完成後，在 **Deployments** 開啟顯示 **Ready** 的部署，確認它對應到要上線的 commit。後續推送到 `main` 會觸發 Production 部署。環境變數有變更時，從 **Deployments** 執行 **Redeploy**，或推送新的 commit 觸發部署。 [GitHub 自動部署](https://vercel.com/docs/git/vercel-for-github) · [環境變數生效範圍](https://vercel.com/docs/environment-variables)

## 3. 驗證部署

1. 開啟 Production 網址，確認雙欄除錯介面能載入。
2. 確認 Dify Chatflow 已發布，且 User Input 有必填的短文字變數 `participant_code`。在左側填入受測代碼、PL/SQL 程式碼及錯誤訊息，再送出問題。確認 Dify 回覆逐步顯示並完整結束。
3. 在同一個對話中追問一次。在瀏覽器開發者工具的 **Network** 查看 `/api/chat-messages`，確認首輪和追問的 `inputs` 都包含 `participant_code`、`faulty_code` 和 `error_message`，且追問沿用首輪取得的 `conversation_id`。

| 現象 | 檢查方式 |
| --- | --- |
| 找不到雙欄介面 | 在 **Deployments** 核對 branch 與 commit，確認包含 `1eef7f9`。 |
| 建置失敗 | 查看該部署的 **Build Logs**，確認 Next.js preset、Root Directory、pnpm 版本，以及鎖定的依賴。 |
| 頁面能開啟，助教卻無法使用 | 確認環境變數有套用到目前的 Production 或 Preview。核對 Dify API Base URL、App ID 與 API Key，再查看 `/api/parameters` 和 `/api/conversations`。這兩個路由可能以 HTTP 200 回傳空陣列或錯誤欄位，也要檢查回應內容。 |
| 回覆中途停止 | 對照瀏覽器中 `/api/chat-messages` 的請求、Vercel **Runtime Logs** 與 Dify 執行記錄，確認是 Dify 回傳錯誤還是 Vercel Function 逾時。 |

[Vercel Runtime Logs](https://vercel.com/docs/logs/runtime) · [Vercel Functions 限制](https://vercel.com/docs/functions/limitations)
