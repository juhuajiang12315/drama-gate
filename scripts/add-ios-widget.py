#!/usr/bin/env python3
# 向 Capacitor 生成的 project.pbxproj 添加 CarWidget Extension target（幂等）
import re, sys

PBX = 'ios/App/App.xcodeproj/project.pbxproj'
s = open(PBX, encoding='utf-8').read()

if 'CarWidgetExtension' in s:
    print('widget target already present, skip')
    sys.exit(0)

# 固定 ID（24 hex），避开现有
IDS = {
    'file_swift':   'AA0000000000000000000001',
    'file_info':    'AA0000000000000000000002',
    'file_product': 'AA0000000000000000000003',
    'build_swift':  'AA0000000000000000000004',
    'build_info':   'AA0000000000000000000005',
    'group':        'AA0000000000000000000006',
    'target':       'AA0000000000000000000007',
    'sources':      'AA0000000000000000000008',
    'frameworks':   'AA0000000000000000000009',
    'resources':    'AA000000000000000000000A',
    'cfg_proj_debug':'AA000000000000000000000B',
    'cfg_proj_release':'AA000000000000000000000C',
    'cfg_tgt_debug':'AA000000000000000000000D',
    'cfg_tgt_release':'AA000000000000000000000E',
    'cfg_list_proj':'AA000000000000000000000F',
    'cfg_list_tgt':'AA0000000000000000000010',
    'dep':          'AA0000000000000000000011',
    'target_dep':   'AA0000000000000000000012',
}

# 1) PBXBuildFile
s = s.replace('/* End PBXBuildFile section */',
    f'''\t\t{IDS['build_swift']} /* CarWidget.swift in Sources */ = {{isa = PBXBuildFile; fileRef = {IDS['file_swift']} /* CarWidget.swift */; }};
\t\t{IDS['build_info']} /* Info.plist in Resources */ = {{isa = PBXBuildFile; fileRef = {IDS['file_info']} /* Info.plist */; }};
/* End PBXBuildFile section */''')

# 2) PBXFileReference
s = s.replace('/* End PBXFileReference section */',
    f'''\t\t{IDS['file_swift']} /* CarWidget.swift */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = CarWidget.swift; sourceTree = "<group>"; }};
\t\t{IDS['file_info']} /* Info.plist */ = {{isa = PBXFileReference; lastKnownFileType = text.plist.xml; path = Info.plist; sourceTree = "<group>"; }};
\t\t{IDS['file_product']} /* CarWidget.appex */ = {{isa = PBXFileReference; explicitFileType = wrapper.app-extension; includeInIndex = 0; path = CarWidget.appex; sourceTree = BUILT_PRODUCTS_DIR; }};
/* End PBXFileReference section */''')

# 3) PBXFrameworksBuildPhase (new)
s = s.replace('/* End PBXFrameworksBuildPhase section */',
    f'''\t\t{IDS['frameworks']} /* Frameworks */ = {{
\t\t\tisa = PBXFrameworksBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t}};
/* End PBXFrameworksBuildPhase section */''')

# 4) PBXGroup: add CarWidget group under root, and product under Products
s = s.replace('\t\t\t\t504EC3041FED79650016851F /* App.app */,',
    f'''\t\t\t\t504EC3041FED79650016851F /* App.app */,
\t\t\t\t{IDS['file_product']} /* CarWidget.appex */,''')
# insert CarWidget group before Frameworks group closing of root children
s = s.replace('\t\t\t\t7F8756D8B27F46E3366F6CEA /* Pods */,',
    f'''\t\t\t\t{IDS['group']} /* CarWidget */,
\t\t\t\t7F8756D8B27F46E3366F6CEA /* Pods */,''')
s = s.replace('/* End PBXGroup section */',
    f'''\t\t{IDS['group']} /* CarWidget */ = {{
\t\t\tisa = PBXGroup;
\t\t\tchildren = (
\t\t\t\t{IDS['file_swift']} /* CarWidget.swift */,
\t\t\t\t{IDS['file_info']} /* Info.plist */,
\t\t\t);
\t\t\tpath = CarWidget;
\t\t\tsourceTree = "<group>";
\t\t}};
/* End PBXGroup section */''')

# 5) PBXNativeTarget
s = s.replace('/* End PBXNativeTarget section */',
    f'''\t\t{IDS['target']} /* CarWidgetExtension */ = {{
\t\t\tisa = PBXNativeTarget;
\t\t\tbuildConfigurationList = {IDS['cfg_list_tgt']} /* Build configuration list for PBXNativeTarget "CarWidgetExtension" */;
\t\t\tbuildPhases = (
\t\t\t\t{IDS['sources']} /* Sources */,
\t\t\t\t{IDS['frameworks']} /* Frameworks */,
\t\t\t\t{IDS['resources']} /* Resources */,
\t\t\t);
\t\t\tbuildRules = (
\t\t\t);
\t\t\tdependencies = (
\t\t\t\t{IDS['dep']} /* PBXTargetDependency */,
\t\t\t);
\t\t\tname = CarWidgetExtension;
\t\t\tproductName = CarWidget;
\t\t\tproductReference = {IDS['file_product']} /* CarWidget.appex */;
\t\t\tproductType = "com.apple.product-type.app-extension";
\t\t}};
/* End PBXNativeTarget section */''')

# 6) PBXProject: targets + TargetAttributes
s = s.replace('\t\t\t\t504EC3031FED79650016851F /* App */,\n\t\t\t);\n\t\t};\n/* End PBXProject section */',
    f'''\t\t\t\t504EC3031FED79650016851F /* App */,
\t\t\t\t{IDS['target']} /* CarWidgetExtension */,
\t\t\t);
\t\t}};
/* End PBXProject section */''')
s = s.replace('\t\t\t\t\t\t504EC3031FED79650016851F = {\n\t\t\t\t\t\t\tCreatedOnToolsVersion = 9.2;',
    f'''\t\t\t\t\t\t{IDS['target']} = {{
\t\t\t\t\t\t\tCreatedOnToolsVersion = 14.0;
\t\t\t\t\t\t\tProvisioningStyle = Automatic;
\t\t\t\t\t\t}};
\t\t\t\t\t\t504EC3031FED79650016851F = {{
\t\t\t\t\t\t\tCreatedOnToolsVersion = 9.2;''')

# 7) PBXResourcesBuildPhase
s = s.replace('/* End PBXResourcesBuildPhase section */',
    f'''\t\t{IDS['resources']} /* Resources */ = {{
\t\t\tisa = PBXResourcesBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t\t{IDS['build_info']} /* Info.plist in Resources */,
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t}};
/* End PBXResourcesBuildPhase section */''')

# 8) PBXSourcesBuildPhase
s = s.replace('/* End PBXSourcesBuildPhase section */',
    f'''\t\t{IDS['sources']} /* Sources */ = {{
\t\t\tisa = PBXSourcesBuildPhase;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t\t{IDS['build_swift']} /* CarWidget.swift in Sources */,
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t}};
/* End PBXSourcesBuildPhase section */''')

# 9) PBXTargetDependency (new section) + container item proxy
s = s.replace('/* End PBXProject section */',
    '''/* Begin PBXTargetDependency section */
\t\t''' + IDS['dep'] + ''' /* PBXTargetDependency */ = {
\t\t\tisa = PBXTargetDependency;
\t\t\ttarget = 504EC3031FED79650016851F /* App */;
\t\t\ttargetProxy = ''' + IDS['target_dep'] + ''' /* PBXContainerItemProxy */;
\t\t};
/* End PBXTargetDependency section */

/* Begin PBXContainerItemProxy section */
\t\t''' + IDS['target_dep'] + ''' /* PBXContainerItemProxy */ = {
\t\t\tisa = PBXContainerItemProxy;
\t\t\tcontainerPortal = 504EC2FC1FED79650016851F /* Project object */;
\t\t\tproxyType = 1;
\t\t\tremoteGlobalIDString = 504EC3031FED79650016851F;
\t\t\tremoteInfo = App;
\t\t};
/* End PBXContainerItemProxy section */

/* End PBXProject section */''')

# 10) XCBuildConfiguration - project level (debug/release) based on project Release 504EC315
s = s.replace('/* End XCBuildConfiguration section */',
    f'''\t\t{IDS['cfg_proj_debug']} /* Debug */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tALWAYS_SEARCH_USER_PATHS = NO;
\t\t\t\tIPHONEOS_DEPLOYMENT_TARGET = 14.0;
\t\t\t\tSDKROOT = iphoneos;
\t\t\t}};
\t\t\tname = Debug;
\t\t}};
\t\t{IDS['cfg_proj_release']} /* Release */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tALWAYS_SEARCH_USER_PATHS = NO;
\t\t\t\tIPHONEOS_DEPLOYMENT_TARGET = 14.0;
\t\t\t\tSDKROOT = iphoneos;
\t\t\t}};
\t\t\tname = Release;
\t\t}};
\t\t{IDS['cfg_tgt_debug']} /* Debug */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;
\t\t\t\tCODE_SIGN_STYLE = Automatic;
\t\t\t\tCURRENT_PROJECT_VERSION = 1;
\t\t\t\t
\t\t\t\tINFOPLIST_FILE = CarWidget/Info.plist;
				GENERATE_INFOPLIST_FILE = NO;
\t\t\t\tIPHONEOS_DEPLOYMENT_TARGET = 14.0;
\t\t\t\tLD_RUNPATH_SEARCH_PATHS = "$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks";
\t\t\t\tMARKETING_VERSION = 1.0;
\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = fun.bluelyk.carshell.CarWidget;
\t\t\t\tPRODUCT_NAME = "$(TARGET_NAME)";
\t\t\t\tSKILL_INSTALLED = NO;
\t\t\t\tSWIFT_EMIT_LOC_STRINGS = YES;
\t\t\t\tSWIFT_VERSION = 5.0;
\t\t\t\tTARGETED_DEVICE_FAMILY = "1,2";
\t\t\t}};
\t\t\tname = Debug;
\t\t}};
\t\t{IDS['cfg_tgt_release']} /* Release */ = {{
\t\t\tisa = XCBuildConfiguration;
\t\t\tbuildSettings = {{
\t\t\t\tASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;
\t\t\t\tCODE_SIGN_STYLE = Automatic;
\t\t\t\tCURRENT_PROJECT_VERSION = 1;
\t\t\t\t
\t\t\t\tINFOPLIST_FILE = CarWidget/Info.plist;
				GENERATE_INFOPLIST_FILE = NO;
\t\t\t\tIPHONEOS_DEPLOYMENT_TARGET = 14.0;
\t\t\t\tLD_RUNPATH_SEARCH_PATHS = "$(inherited) @executable_path/Frameworks @executable_path/../../Frameworks";
\t\t\t\tMARKETING_VERSION = 1.0;
\t\t\t\tPRODUCT_BUNDLE_IDENTIFIER = fun.bluelyk.carshell.CarWidget;
\t\t\t\tPRODUCT_NAME = "$(TARGET_NAME)";
\t\t\t\tSKILL_INSTALLED = NO;
\t\t\t\tSWIFT_EMIT_LOC_STRINGS = YES;
\t\t\t\tSWIFT_VERSION = 5.0;
\t\t\t\tTARGETED_DEVICE_FAMILY = "1,2";
\t\t\t}};
\t\t\tname = Release;
\t\t}};
/* End XCBuildConfiguration section */''')

# 11) XCConfigurationList
s = s.replace('/* End XCConfigurationList section */',
    f'''\t\t{IDS['cfg_list_proj']} /* Build configuration list for PBXNativeTarget "CarWidgetExtension" */ = {{
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t{IDS['cfg_proj_debug']} /* Debug */,
\t\t\t\t{IDS['cfg_proj_release']} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = Release;
\t\t}};
\t\t{IDS['cfg_list_tgt']} /* Build configuration list for PBXNativeTarget "CarWidgetExtension" */ = {{
\t\t\tisa = XCConfigurationList;
\t\t\tbuildConfigurations = (
\t\t\t\t{IDS['cfg_tgt_debug']} /* Debug */,
\t\t\t\t{IDS['cfg_tgt_release']} /* Release */,
\t\t\t);
\t\t\tdefaultConfigurationIsVisible = 0;
\t\t\tdefaultConfigurationName = Release;
\t\t}};
/* End XCConfigurationList section */''')

open(PBX,'w',encoding='utf-8').write(s)
print('pbxproj updated with CarWidgetExtension target')
