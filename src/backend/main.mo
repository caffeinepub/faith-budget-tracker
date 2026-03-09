import MixinStorage "blob-storage/Mixin";
import Storage "blob-storage/Storage";

actor {
  include MixinStorage();

  type Data = {
    id : Text;
    blob : Storage.ExternalBlob;
    name : Text;
  };
};
