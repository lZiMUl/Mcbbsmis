import type { ChangeEvent, ReactNode } from 'react';

import type { IBilibiliProfileCardProps } from '../../interfaces/IBilibiliProfileCardProps';

export default function BilibiliProfileCard({
  config,
  translate,
  onUpdateConfig
}: IBilibiliProfileCardProps): ReactNode {
  return (
    <div className="card">
      <h2 id="bilibiliProfile">🎬 Bilibili {translate('bilibiliProfile')}</h2>
      <div className="grid-2" id="bilibili-fields">
        <div>
          <label htmlFor="roomid-input" id="bili-roomid">
            {translate('bili-roomid')}
          </label>
          <input
            id="roomid-input"
            name="roomid"
            placeholder="Live room ID"
            type="number"
            value={config ? config.bilibili.roomid : ''}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onUpdateConfig({
                bilibili: {
                  ...(config
                    ? config.bilibili
                    : { roomid: 0, userid: 0, username: '' }),
                  roomid: Number(event.target.value)
                }
              })
            }
          />
        </div>
        <div>
          <label htmlFor="bili_userid-input" id="bili-userid">
            {translate('bili-userid')}
          </label>
          <input
            id="bili_userid-input"
            name="userid"
            placeholder="Bilibili user ID"
            type="number"
            value={config ? config.bilibili.userid : ''}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onUpdateConfig({
                bilibili: {
                  ...(config
                    ? config.bilibili
                    : { roomid: 0, userid: 0, username: '' }),
                  userid: Number(event.target.value)
                }
              })
            }
          />
        </div>
        <div>
          <label htmlFor="bili_username-input" id="bili-username">
            {translate('bili-username')}
          </label>
          <input
            id="bili_username-input"
            name="username_bili"
            placeholder="Bilibili username"
            type="text"
            value={config ? config.bilibili.username : ''}
            onChange={(event: ChangeEvent<HTMLInputElement>): void =>
              onUpdateConfig({
                bilibili: {
                  ...(config
                    ? config.bilibili
                    : { roomid: 0, userid: 0, username: '' }),
                  username: event.target.value
                }
              })
            }
          />
        </div>
      </div>
    </div>
  );
}
