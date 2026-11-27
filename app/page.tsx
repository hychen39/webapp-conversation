import Main from '@/app/components'
import packageInfo from '@/package.json'

export default function App() {
  return <Main version={packageInfo.version} />
}
