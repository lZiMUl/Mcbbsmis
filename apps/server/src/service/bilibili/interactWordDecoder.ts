import protobuf, { Type } from 'protobufjs';
import Config from '../../config';
import type { IInteractWordV2Data } from '../../interfaces/IInteractWordV2Data';

class InteractWordDecoder {
  private readonly type: Type = protobuf
    .loadSync(Config.PROTO_FILE_PATH)
    .lookupType('InteractWordV2');

  public decode(pb: string): IInteractWordV2Data {
    return this.type
      .decode(Buffer.from(pb, 'base64'))
      .toJSON() as IInteractWordV2Data;
  }
}

export default InteractWordDecoder;
