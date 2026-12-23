import styles from './chat-loading.module.css';

export default function ChatLoading(){
 return <div className={styles.loading} role="status" aria-label="Loading chats">
  <div className={styles.caption} aria-hidden="true"><span>Loading chats</span><span className={styles.dots}><i/><i/><i/></span></div>
  <div className={styles.preview} aria-hidden="true">{[0,1,2].map(row=><div className={styles.row} data-own={row===1} key={row}><span className={styles.avatar}/><div className={styles.bubble}><span className={styles.name}/><span className={styles.line}/><span className={styles.shortLine}/></div></div>)}</div>
 </div>;
}
