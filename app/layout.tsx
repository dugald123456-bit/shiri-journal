import "./globals.css";
export const metadata={title:"拾日 · 私人日记",description:"写下日常，收藏值得记住的时刻。",icons:{icon:"/favicon.svg"}};
export default function RootLayout({children}:{children:React.ReactNode}) {
 return <html lang="zh-CN"><body>{children}</body></html>;
}
