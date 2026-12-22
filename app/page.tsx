import Diary from './Diary';
import {chatGPTSignInPath,chatGPTSignOutPath} from './chatgpt-auth';
export default function Page(){
 return <Diary signIn={chatGPTSignInPath('/')} signOut={chatGPTSignOutPath('/')} />;
}
