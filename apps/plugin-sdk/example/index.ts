import { Plugin } from '@lzimul/mcbbsmis-plugin-sdk';
import type {
    IListenInterceptEvent,
    IPlugin,
    IPluginContext
} from '@lzimul/mcbbsmis-plugin-sdk';

type TDisposer = () => void;

type TUserJoinData = {
    uname?: string;
};
type TdisposeListen = TDisposer | undefined
type TData = TUserJoinData | undefined
type TUname = string | undefined

/**
 * Example Mcbbsmis plugin.
 *
 * Demonstrates the plugin lifecycle with a simple live-room welcome: when a
 * viewer joins the Bilibili live room, send a welcome danmaku.
 */
export default class MyPlugin extends Plugin implements IPlugin {
    private disposeListen: TdisposeListen = void 0;

    public onLoad(context: IPluginContext): void {
        context.logger.info(`[${context.name}] loaded`);
    }

    public onEnable(context: IPluginContext): void {
        this.disposeListen = context.intercept.listen(
            (event: IListenInterceptEvent): void => {
                if (event.source !== 'bilibili' || event.event !== 'USER_JOIN') {
                    return;
                }
                const data: TData = event.data as TData;
                const uname: TUname = data?.uname;
                if (typeof uname !== 'string' || uname.trim() === '') {
                    return;
                }
                const message: string = `欢迎 ${uname} 进入直播间`;
                context.logger.info(message);
                void context.danmaku.send(message);
            }
        );
    }

    public onDisable(context: IPluginContext): void {
        if (this.disposeListen) {
            this.disposeListen();
            this.disposeListen = void 0;
        }
        context.logger.info(`[${context.name}] disabled`);
    }

    public onUnload(context: IPluginContext): void {
        context.logger.info(`[${context.name}] unloaded`);
    }
}
