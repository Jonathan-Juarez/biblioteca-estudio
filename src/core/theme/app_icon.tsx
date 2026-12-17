/* eslint-disable react-refresh/only-export-components */
import { HugeiconsIcon, type HugeiconsIconProps, type IconSvgElement } from '@hugeicons/react';
import {
  Add01Icon, BookMarkedIcon, BookOpen01Icon, BookmarkCheck01Icon, Calendar01Icon, Cancel01Icon, CheckmarkCircle01Icon,
  ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, CircleDotIcon, Copy01Icon, CrossIcon, Delete01Icon, Download01Icon,
  Eraser01Icon, EyeIcon, FileTextIcon, Flag01Icon, FolderAddIcon, FolderOpenIcon, Globe02Icon, Image01Icon, InformationCircleIcon,
  JusticeScaleIcon, LibraryIcon, Link01Icon, MailSend01Icon, Maximize01Icon, Menu01Icon, MonitorIcon, MonitorPlayIcon,
  MoreHorizontalIcon, MusicNote01Icon, PauseIcon, PencilEdit01Icon, PlayIcon, RotateLeft01Icon, Search01Icon, Settings01Icon,
  ShieldCheckIcon, SparklesIcon, SquareIcon, TableColumnsSplitIcon, Tag01Icon, Tick01Icon, Upload01Icon, ViewOffIcon, VolumeHighIcon,
  FavouriteIcon,
} from '@hugeicons/core-free-icons';

type IconProps = Omit<HugeiconsIconProps, 'icon'>;
const createIcon = (icon: IconSvgElement) => (props: IconProps) => <HugeiconsIcon icon={icon} {...props} />;

export const Add = createIcon(Add01Icon);
export const BookOpen = createIcon(BookOpen01Icon);
export const BookMarked = createIcon(BookMarkedIcon);
export const BookmarkCheck = createIcon(BookmarkCheck01Icon);
export const Calendar = createIcon(Calendar01Icon);
export const Check = createIcon(Tick01Icon);
export const CheckCircle2 = createIcon(CheckmarkCircle01Icon);
export const ChevronDown = createIcon(ChevronDownIcon);
export const ChevronLeft = createIcon(ChevronLeftIcon);
export const ChevronRight = createIcon(ChevronRightIcon);
export const CircleDot = createIcon(CircleDotIcon);
export const Columns2 = createIcon(TableColumnsSplitIcon);
export const Copy = createIcon(Copy01Icon);
export const Cross = createIcon(CrossIcon);
export const Download = createIcon(Download01Icon);
export const Eraser = createIcon(Eraser01Icon);
export const Eye = createIcon(EyeIcon);
export const EyeOff = createIcon(ViewOffIcon);
export const FileText = createIcon(FileTextIcon);
export const Flag = createIcon(Flag01Icon);
export const FolderOpen = createIcon(FolderOpenIcon);
export const FolderPlus = createIcon(FolderAddIcon);
export const Globe = createIcon(Globe02Icon);
export const Heart = createIcon(FavouriteIcon);
export const Image = createIcon(Image01Icon);
export const Info = createIcon(InformationCircleIcon);
export const Library = createIcon(LibraryIcon);
export const Link2 = createIcon(Link01Icon);
export const Maximize2 = createIcon(Maximize01Icon);
export const Menu = createIcon(Menu01Icon);
export const Monitor = createIcon(MonitorIcon);
export const MonitorPlay = createIcon(MonitorPlayIcon);
export const MoreHorizontal = createIcon(MoreHorizontalIcon);
export const Music = createIcon(MusicNote01Icon);
export const Pause = createIcon(PauseIcon);
export const Pencil = createIcon(PencilEdit01Icon);
export const Play = createIcon(PlayIcon);
export const Plus = Add;
export const RotateCcw = createIcon(RotateLeft01Icon);
export const Scale = createIcon(JusticeScaleIcon);
export const Search = createIcon(Search01Icon);
export const Send = createIcon(MailSend01Icon);
export const Settings = createIcon(Settings01Icon);
export const ShieldCheck = createIcon(ShieldCheckIcon);
export const Sparkles = createIcon(SparklesIcon);
export const Square = createIcon(SquareIcon);
export const Tags = createIcon(Tag01Icon);
export const Trash2 = createIcon(Delete01Icon);
export const Upload = createIcon(Upload01Icon);
export const Volume2 = createIcon(VolumeHighIcon);
export const X = createIcon(Cancel01Icon);
